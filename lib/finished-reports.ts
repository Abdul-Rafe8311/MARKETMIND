import "server-only";
import { z } from "zod";
import { reportTitle, titleFor } from "./report-title";
import { marketSchema, reportResultSchema, trendSchema, type Market, type ReportResult, type Trend } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";
import type { Verdict } from "./supabase/types";

export type FinishedReport = {
  id: string;
  title: string;
  verdict: Verdict;
  score: number;
  createdAt: string;
  result: ReportResult;
};

/** A user's finished reports in full, newest first. */
export async function loadFinishedReports(userId: string, limit: number): Promise<FinishedReport[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, result, verdict, score, created_at")
    .eq("user_id", userId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Loading reports failed: ${error.message}`);
  return data.flatMap((row) => {
    const result = reportResultSchema.safeParse(row.result);
    if (!result.success || !row.verdict || row.score === null) return [];
    const { id, verdict, score, created_at: createdAt } = row;
    return [{ id, title: reportTitle(row), verdict, score, createdAt, result: result.data }];
  });
}

/** What the market trends page needs from a report. */
export type TrendReport = { id: string; title: string; verdict: Verdict; score: number; market: Market; trend: Trend | null };

/** How far back to look for one report per product. */
const LOOKBACK = 50;

const trendRowSchema = z.object({
  id: z.string(),
  query: z.string(),
  verdict: z.enum(["GO", "RISKY", "NO-GO"]),
  score: z.number(),
  product: z.string().nullable(),
  market: marketSchema,
  trend: trendSchema.nullable().catch(null),
});

/** The latest finished report of each product, newest first, so every one links to a report that exists. */
export async function loadLatestPerProduct(userId: string, limit: number): Promise<TrendReport[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, verdict, score, product:result->product, market:result->market, trend:result->trend")
    .eq("user_id", userId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(LOOKBACK);
  if (error) throw new Error(`Loading reports failed: ${error.message}`);

  const seen = new Set<string>();
  return data
    .flatMap((row) => trendRowSchema.safeParse(row).data ?? [])
    .map(({ id, query, verdict, score, product, market, trend }) => ({ id, title: titleFor(query, product), verdict, score, market, trend }))
    .filter(({ title }) => {
      const key = title.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}
