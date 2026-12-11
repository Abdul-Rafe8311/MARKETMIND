import type { ReportRow } from "./supabase/types";
import { reportResultSchema } from "./schemas/report";

/** The cleaned-up product name once known, so a pasted link doesn't become the title. */
export function reportTitle(report: Pick<ReportRow, "query" | "result">): string {
  const result = reportResultSchema.safeParse(report.result);
  return titleFor(report.query, result.success ? result.data.product : null);
}

/** The same title, from the product name alone, when a list didn't load the whole result. */
export function titleFor(query: string, product: string | null): string {
  if (product) return productTitle(product);
  return query.includes("://") ? query : productTitle(query);
}

export const productTitle = (product: string): string => product.charAt(0).toUpperCase() + product.slice(1);
