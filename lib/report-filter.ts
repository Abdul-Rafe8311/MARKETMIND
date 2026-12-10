import type { ReportSummary } from "./report-summary";
import type { Verdict } from "./supabase/types";

export type ReportSort = "newest" | "oldest" | "highest" | "lowest";
export type ReportFilter = { search: string; verdict: Verdict | "all"; sort: ReportSort };

export function filterReports(reports: ReportSummary[], { search, verdict, sort }: ReportFilter): ReportSummary[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return reports
    .filter(({ title }) => words.every((word) => title.toLowerCase().includes(word)))
    .filter((report) => verdict === "all" || report.verdict === verdict)
    .toSorted(COMPARE[sort]);
}

type Compare = (a: ReportSummary, b: ReportSummary) => number;

const newest: Compare = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

/** Reports without a score go last either way. */
const byScore =
  (direction: 1 | -1): Compare =>
  (a, b) => {
    if (a.score === null || b.score === null) return Number(a.score === null) - Number(b.score === null);
    return (a.score - b.score) * direction || newest(a, b);
  };

const COMPARE: Record<ReportSort, Compare> = {
  newest,
  oldest: (a, b) => newest(b, a),
  highest: byScore(-1),
  lowest: byScore(1),
};
