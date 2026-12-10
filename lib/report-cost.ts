import "server-only";
import type { RunCost } from "./apify";
import { createAdminSupabase } from "./supabase/admin";

/** Records what a report cost on Apify, in the log and the database. Zero means everything came from the cache. */
export async function saveReportCost(reportId: string, runs: RunCost[]): Promise<void> {
  const total = runs.reduce((sum, run) => sum + run.usd, 0);
  const breakdown = runs.map(({ actor, usd }) => `${actor} $${usd.toFixed(4)}`).join(", ") || "no runs";
  console.log(`Report ${reportId} cost $${total.toFixed(4)} on Apify (${breakdown})`);

  const { error } = await createAdminSupabase().from("report_costs").insert({ report_id: reportId, apify_usd: total, runs });
  if (error) console.error(`Saving the cost of report ${reportId} failed:`, error.message);
}
