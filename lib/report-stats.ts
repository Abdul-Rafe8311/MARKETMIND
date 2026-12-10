import type { ReportSummary } from "./report-summary";
import type { Verdict } from "./supabase/types";

export type ReportStats = { total: number; byVerdict: Record<Verdict, number> };

/** Counts finished reports. One that failed or is still running has no verdict. */
export function countReports(reports: Pick<ReportSummary, "verdict">[]): ReportStats {
  const byVerdict: Record<Verdict, number> = { GO: 0, RISKY: 0, "NO-GO": 0 };
  for (const { verdict } of reports) if (verdict) byVerdict[verdict] += 1;
  return { total: byVerdict.GO + byVerdict.RISKY + byVerdict["NO-GO"], byVerdict };
}
