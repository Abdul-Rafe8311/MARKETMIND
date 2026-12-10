import type { ReportRow } from "./supabase/types";
import { reportResultSchema } from "./schemas/report";

/** The cleaned-up product name once known, so a pasted link doesn't become the title. */
export function reportTitle(report: Pick<ReportRow, "query" | "result">): string {
  const result = reportResultSchema.safeParse(report.result);
  if (result.success) return productTitle(result.data.product);
  return report.query.includes("://") ? report.query : productTitle(report.query);
}

export const productTitle = (product: string): string => product.charAt(0).toUpperCase() + product.slice(1);
