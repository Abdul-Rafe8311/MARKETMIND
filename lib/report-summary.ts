import "server-only";
import { z } from "zod";
import { loadCompletionTimes } from "./completion-times";
import { countReports, type ReportStats } from "./report-stats";
import { titleFor } from "./report-title";
import { countryCodeSchema, currencyCodeSchema, type CountryCode } from "./countries";
import { getRates } from "./rates";
import { reportMoney } from "./report-money";
import { marketSchema } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";
import type { Verdict } from "./supabase/types";
import { formatDate, pluralise } from "./utils";

const MAX_REPORTS = 200;

/** Just what a report's card shows, so a list doesn't send whole reports to the browser. */
export type ReportSummary = {
  id: string;
  title: string;
  verdict: Verdict;
  score: number;
  createdAt: string;
  date: string;
  detail: string;
  image: string | null;
  /** Already written in the report's own currency. Null on the free plan, where it's locked. */
  suggestedPrice: string | null;
  country: CountryCode;
};

// The database picks these few fields out of each report, so a long history doesn't mean sending every report's competitors and sources.
const rowSchema = z.object({
  id: z.string(),
  query: z.string(),
  verdict: z.enum(["GO", "RISKY", "NO-GO"]),
  score: z.number(),
  created_at: z.string(),
  product: z.string().nullable(),
  market: marketSchema,
  image: z.string().nullable().catch(null),
  country: countryCodeSchema,
  currency: currencyCodeSchema,
});

/** Finished reports only, newest first. */
export async function loadReportSummaries(userId: string, limit = MAX_REPORTS): Promise<ReportSummary[]> {
  const [rows, completed, prices, rates] = await Promise.all([loadRows(userId, limit), loadCompletionTimes(), loadSuggestedPrices(), getRates()]);
  return rows.map(({ id, query, verdict, score, created_at, product, market, image, country, currency }) => {
    const { format } = reportMoney({ country, currency }, rates);
    const price = prices.get(id);
    return {
      id,
      title: titleFor(query, product),
      verdict,
      score,
      createdAt: created_at,
      date: formatDate(completed.get(id) ?? created_at),
      detail: `${pluralise(market.competitorCount, "listing")}, ${format(market.minPrice)} to ${format(market.maxPrice)}`,
      image,
      suggestedPrice: price === undefined ? null : format(price),
      country,
    };
  });
}

async function loadRows(userId: string, limit: number): Promise<z.infer<typeof rowSchema>[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, verdict, score, created_at, product:result->product, market:result->market, image:result->competitors->0->image, country:result->country, currency:result->currency")
    .eq("user_id", userId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Loading reports failed: ${error.message}`);
  return data.flatMap((row) => rowSchema.safeParse(row).data ?? []);
}

/** How many reports, and how many of each verdict, without loading any of them. */
export async function loadReportStats(userId: string): Promise<ReportStats> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("reports").select("verdict").eq("user_id", userId).eq("status", "done");
  if (error) throw new Error(`Counting reports failed: ${error.message}`);
  return countReports(data.flatMap(({ verdict }) => (verdict ? [{ verdict }] : [])));
}

const pricedSchema = z.object({ report_id: z.string(), price: z.number() });

/** Row-level security returns nothing here to someone on the free plan. */
async function loadSuggestedPrices(): Promise<Map<string, number>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("report_insights")
    .select("report_id, price:content->strategy->suggestedPrice")
    .limit(MAX_REPORTS);
  if (error) console.error("Loading suggested prices failed:", error.message);
  const rows = (data ?? []).flatMap((row) => pricedSchema.safeParse(row).data ?? []);
  return new Map(rows.map(({ report_id, price }) => [report_id, price]));
}
