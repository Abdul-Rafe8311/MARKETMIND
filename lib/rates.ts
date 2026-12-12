import "server-only";
import { z } from "zod";
import { CURRENCIES } from "./countries";
import { MOCK_RATES, type Rates } from "./currency";
import { isMockMode } from "./fixtures";
import { fetchJson } from "./http";

const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 4_000;
/** After a failure, wait this long before asking again, so a dead service doesn't slow every page. */
const RETRY_AFTER_MS = 5 * 60 * 1000;

const responseSchema = z.object({ result: z.literal("success"), rates: z.record(z.string(), z.number().positive()) });

/** Every currency we show, or an error: a half-filled table would give wrong prices. */
function readRates(all: Record<string, number>): Rates {
  const entries = CURRENCIES.map((code) => [code, all[code]] as const);
  const missing = entries.filter(([, rate]) => rate === undefined).map(([code]) => code);
  if (missing.length > 0) throw new Error(`Exchange rates lack ${missing.join(", ")}`);
  return Object.fromEntries(entries) as Rates;
}

let stored: { rates: Rates | null; until: number } | null = null;

/**
 * Today's approximate rates, kept for 24 hours. Fetched here on the server only, with no key.
 * Null when they can't be loaded: callers then show prices in their original currency.
 */
export async function getRates(): Promise<Rates | null> {
  if (isMockMode) return MOCK_RATES;
  if (stored && stored.until > Date.now()) return stored.rates;
  try {
    const { rates } = await fetchJson({ url: RATES_URL, schema: responseSchema, timeoutMs: TIMEOUT_MS });
    stored = { rates: readRates(rates), until: Date.now() + ONE_DAY_MS };
  } catch (error) {
    console.error("Loading exchange rates failed:", error instanceof Error ? error.message : error);
    // Keep serving the last good rates if there are any, even a little stale.
    stored = { rates: stored?.rates ?? null, until: Date.now() + RETRY_AFTER_MS };
  }
  return stored.rates;
}
