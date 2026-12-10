import "server-only";
import { reportTitle } from "./report-title";
import { reportResultSchema, type ReportResult } from "./schemas/report";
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
