import "server-only";
import { reportTitle } from "./report-title";
import { reportResultSchema } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";
import type { ReportRow, ReportStatus, Verdict } from "./supabase/types";
import { formatDate, formatPrice, pluralise } from "./utils";

const MAX_REPORTS = 200;

/** Just what a report's card shows, so a list doesn't send whole reports to the browser. */
export type ReportSummary = {
  id: string;
  title: string;
  status: ReportStatus;
  verdict: Verdict | null;
  score: number | null;
  createdAt: string;
  date: string;
  detail: string;
};

type ListedRow = Pick<ReportRow, "id" | "query" | "result" | "status" | "verdict" | "score" | "created_at">;

/** Newest first. */
export async function loadReportSummaries(userId: string): Promise<ReportSummary[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, result, status, verdict, score, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(MAX_REPORTS);
  if (error) throw new Error(`Loading reports failed: ${error.message}`);
  return data.map(summarise);
}

export function summarise(report: ListedRow): ReportSummary {
  const { id, status, verdict, score, created_at } = report;
  return {
    id,
    title: reportTitle(report),
    status,
    verdict,
    score,
    createdAt: created_at,
    date: formatDate(created_at),
    detail: describe(report),
  };
}

function describe({ status, result }: ListedRow): string {
  if (status === "running") return "Researching, watch it live";
  const parsed = reportResultSchema.safeParse(result);
  if (!parsed.success) return "Didn't finish, so it wasn't counted";
  const { competitorCount, minPrice, maxPrice } = parsed.data.market;
  return `${pluralise(competitorCount, "listing")}, ${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`;
}
