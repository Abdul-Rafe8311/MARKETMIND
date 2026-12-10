import "server-only";
import { z } from "zod";
import { serverEnv } from "./env";
import { fetchJson } from "./http";

const API = "https://api.apify.com/v2";
// Some actors refuse a cap below $0.50. Real cost is kept down by asking for few results.
const MAX_RUN_COST_USD = 0.5;

const runSchema = z.object({ data: z.object({ id: z.string(), defaultDatasetId: z.string() }) });

type ActorRun<T> = {
  actor: string;
  input: object;
  itemSchema: z.ZodType<T>;
  seconds: number;
  memoryMb: number;
};

/**
 * Runs an Apify actor for at most `seconds`, then returns whatever it has
 * collected so far. A slow scrape gives partial results instead of none.
 */
export async function runActor<T>({ actor, input, itemSchema, seconds, memoryMb }: ActorRun<T>): Promise<T[]> {
  const token = serverEnv("APIFY_TOKEN");
  const options = new URLSearchParams({
    timeout: String(seconds),
    memory: String(memoryMb),
    maxTotalChargeUsd: String(MAX_RUN_COST_USD),
  });
  const { data: run } = await fetchJson({
    url: `${API}/acts/${actor}/runs?${options}`,
    method: "POST",
    token,
    body: input,
    schema: runSchema,
    timeoutMs: 10_000,
  });
  await fetchJson({
    url: `${API}/actor-runs/${run.id}?waitForFinish=${seconds}`,
    token,
    schema: runSchema,
    timeoutMs: (seconds + 5) * 1000,
  });
  const items = await fetchJson({
    url: `${API}/datasets/${run.defaultDatasetId}/items?clean=true`,
    token,
    schema: z.array(z.unknown()),
    timeoutMs: 10_000,
  });
  return items.flatMap((item) => {
    const parsed = itemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}
