import type { ReportRow } from "./supabase/types";
import { reportResultSchema } from "./schemas/report";

/** The cleaned-up product name once known, so a pasted link doesn't become the title. */
export function reportTitle(report: Pick<ReportRow, "query" | "result">): string {
  const result = reportResultSchema.safeParse(report.result);
  if (!result.success) return report.query;
  const name = result.data.product;
  return name.charAt(0).toUpperCase() + name.slice(1);
}
