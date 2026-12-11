import type { Verdict } from "./supabase/types";

export type ReportStats = { total: number; byVerdict: Record<Verdict, number> };

export function countReports(reports: { verdict: Verdict }[]): ReportStats {
  const byVerdict: Record<Verdict, number> = { GO: 0, RISKY: 0, "NO-GO": 0 };
  for (const { verdict } of reports) byVerdict[verdict] += 1;
  return { total: byVerdict.GO + byVerdict.RISKY + byVerdict["NO-GO"], byVerdict };
}
