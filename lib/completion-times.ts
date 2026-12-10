import "server-only";
import { cache } from "react";
import { createServerSupabase } from "./supabase/server";

const MAX_REPORTS = 200;

/** When each of the signed-in user's reports was finished: the moment its last agent was. */
export const loadCompletionTimes = cache(async (): Promise<Map<string, string>> => {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("report_steps")
    .select("report_id, updated_at")
    .eq("agent", "strategist")
    .eq("status", "done")
    .order("updated_at", { ascending: false })
    .limit(MAX_REPORTS);
  if (error) console.error("Loading completion times failed:", error.message);
  return new Map((data ?? []).map(({ report_id, updated_at }) => [report_id, updated_at]));
});
