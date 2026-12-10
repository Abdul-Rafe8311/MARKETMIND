import "server-only";
import { z } from "zod";
import { serverEnv } from "./env";
import { fetchJson } from "./http";

const API = "https://api.apify.com/v2";
const MONTHLY_CAP_USD = 7;

const limitsSchema = z.object({ data: z.object({ current: z.object({ monthlyUsageUsd: z.number() }) }) });
const runSchema = z.object({
  data: z.object({ id: z.string(), defaultDatasetId: z.string(), usageTotalUsd: z.number().default(0) }),
});

export type RunCost = { actor: string; usd: number };
export type OnCost = (cost: RunCost) => void;

type ActorRun<T> = {
  actor: string;
  input: object;
  itemSchema: z.ZodType<T>;
  seconds: number;
  memoryMb: number;
  /** Some actors refuse a low limit. Real cost is kept down by asking for few results. */
  maxCostUsd: number;
  onCost: OnCost;
};

/** This month's Apify spending has passed the cap, so nothing was run. */
export class ApifyCapError extends Error {}

/**
 * Runs an Apify actor for at most `seconds`, then returns whatever it has
 * collected so far. A slow scrape gives partial results instead of none.
 */
export async function runActor<T>(run: ActorRun<T>): Promise<T[]> {
  const { actor, input, itemSchema, seconds, memoryMb, maxCostUsd, onCost } = run;
  const token = serverEnv("APIFY_TOKEN");
  await checkCap(token);

  const options = new URLSearchParams({
    timeout: String(seconds),
    memory: String(memoryMb),
    maxTotalChargeUsd: String(maxCostUsd),
  });
  const { data: started } = await fetchJson({
    url: `${API}/acts/${actor}/runs?${options}`,
    method: "POST",
    token,
    body: input,
    schema: runSchema,
    timeoutMs: 10_000,
  });
  const { data: finished } = await fetchJson({
    url: `${API}/actor-runs/${started.id}?waitForFinish=${seconds}`,
    token,
    schema: runSchema,
    timeoutMs: (seconds + 5) * 1000,
  });
  onCost({ actor, usd: finished.usageTotalUsd });

  const items = await fetchJson({
    url: `${API}/datasets/${started.defaultDatasetId}/items?clean=true`,
    token,
    schema: z.array(z.unknown()),
    timeoutMs: 10_000,
  });
  return items.flatMap((item) => {
    const parsed = itemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Asks Apify for the bill itself. If that can't be read, this throws too, so nothing is spent blind. */
async function checkCap(token: string): Promise<void> {
  const { data } = await fetchJson({ url: `${API}/users/me/limits`, token, schema: limitsSchema, timeoutMs: 5_000 });
  const spent = data.current.monthlyUsageUsd;
  if (spent > MONTHLY_CAP_USD) {
    throw new ApifyCapError(`Apify spend is $${spent.toFixed(2)} this month, over the $${MONTHLY_CAP_USD} cap`);
  }
}
