import "server-only";
import { z } from "zod";
import { loadCompletionTimes } from "./completion-times";
import { loadFinishedReports, type FinishedReport } from "./finished-reports";
import { insightsSchema } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";
import { formatDate, formatPrice, pluralise } from "./utils";

const MAX_REPORTS = 200;

/** Just what a report's card shows, so a list doesn't send whole reports to the browser. */
export type ReportSummary = Omit<FinishedReport, "result"> & {
  date: string;
  detail: string;
  image: string | null;
  /** Null on the free plan, where it's locked. */
  suggestedPrice: number | null;
};

/** Finished reports only, newest first. */
export async function loadReportSummaries(userId: string): Promise<ReportSummary[]> {
  const [reports, completed, prices] = await Promise.all([
    loadFinishedReports(userId, MAX_REPORTS),
    loadCompletionTimes(),
    loadSuggestedPrices(),
  ]);
  return reports.map(({ result, ...report }) => {
    const { competitorCount, minPrice, maxPrice } = result.market;
    return {
      ...report,
      date: formatDate(completed.get(report.id) ?? report.createdAt),
      detail: `${pluralise(competitorCount, "listing")}, ${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`,
      image: result.competitors.find(({ image }) => image)?.image ?? null,
      suggestedPrice: prices.get(report.id) ?? null,
    };
  });
}

const pricedSchema = z.object({ report_id: z.string(), content: insightsSchema });

/** Row-level security returns nothing here to someone on the free plan. */
async function loadSuggestedPrices(): Promise<Map<string, number>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("report_insights").select("report_id, content").limit(MAX_REPORTS);
  if (error) console.error("Loading suggested prices failed:", error.message);
  const rows = (data ?? []).flatMap((row) => pricedSchema.safeParse(row).data ?? []);
  return new Map(rows.map(({ report_id, content }) => [report_id, content.strategy.suggestedPrice]));
}
