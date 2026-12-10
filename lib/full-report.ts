import "server-only";
import { z } from "zod";
import { insightsSchema, marginSchema, reportResultSchema, type FullReport } from "./schemas/report";
import { createServerSupabase, getUser } from "./supabase/server";

/** A finished report as the signed-in user is allowed to see it, or null. Row-level security decides. */
export async function loadFullReport(id: string): Promise<FullReport | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const user = await getUser();
  if (!user) return null;

  const supabase = await createServerSupabase();
  const [report, insights, margin] = await Promise.all([
    supabase.from("reports").select("verdict, score, result").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase.from("report_insights").select("content").eq("report_id", id).maybeSingle(),
    supabase.from("report_margins").select("content").eq("report_id", id).maybeSingle(),
  ]);
  const result = reportResultSchema.safeParse(report.data?.result);
  const content = insightsSchema.safeParse(insights.data?.content);
  const { verdict = null, score = null } = report.data ?? {};
  if (!verdict || score === null || !result.success || !content.success) return null;
  return {
    verdict,
    score,
    result: result.data,
    insights: content.data,
    margin: marginSchema.safeParse(margin.data?.content).data ?? null,
  };
}
