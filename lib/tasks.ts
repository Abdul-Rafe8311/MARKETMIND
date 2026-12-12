import "server-only";
import { loadCompletionTimes } from "./completion-times";
import { reportTitle } from "./report-title";
import { createAdminSupabase } from "./supabase/admin";
import { createServerSupabase } from "./supabase/server";
import type { ReportRow, StepRow } from "./supabase/types";

// Longer than the pipeline is allowed to run, so anything older has died.
const STALE_AFTER_MS = 6 * 60 * 1000;
const FAILED_SHOWN_FOR_MS = 24 * 60 * 60 * 1000;
const FAILED_SHOWN = 3;
/** Timing the last few reports is enough for an estimate. */
const TIMED_REPORTS = 5;

/** A report being researched right now. */
export type Task = { id: string; title: string; query: string; startedAt: string; steps: StepRow[] };
export type FailedTask = { id: string; title: string; query: string };

const isStale = ({ status, created_at }: Pick<ReportRow, "status" | "created_at">): boolean =>
  status === "running" && Date.now() - Date.parse(created_at) > STALE_AFTER_MS;

/** Fails a report whose research died, which also returns its credit. */
export async function failIfStale<T extends Pick<ReportRow, "id" | "status" | "created_at">>(report: T): Promise<T> {
  if (!isStale(report)) return report;
  await createAdminSupabase().rpc("fail_report", { p_report_id: report.id });
  return { ...report, status: "failed" };
}

/** How long research may run before the daily job counts it as dead. The pipeline is stopped at 5 minutes. */
const REAPED_AFTER_MINUTES = 10;

/** Fails every report stuck running, which returns their credits. Returns how many. */
export async function failStaleReports(): Promise<number> {
  const { data, error } = await createAdminSupabase().rpc("fail_stale_reports", { p_minutes: REAPED_AFTER_MINUTES });
  if (error) throw new Error(`Failing stale reports failed: ${error.message}`);
  return data;
}

/** Everything in progress, newest first, and what recently went wrong. */
export async function loadTasks(userId: string): Promise<{ active: Task[]; failed: FailedTask[] }> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, result, status, created_at")
    .eq("user_id", userId)
    .in("status", ["running", "failed"])
    .gt("created_at", new Date(Date.now() - FAILED_SHOWN_FOR_MS).toISOString())
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Loading research failed: ${error.message}`);

  const reports = await Promise.all(data.map(failIfStale));
  const running = reports.filter(({ status }) => status === "running");
  const steps = await loadSteps(running.map(({ id }) => id));
  return {
    active: running.map((report) => ({
      id: report.id,
      title: reportTitle(report),
      query: report.query,
      startedAt: report.created_at,
      steps: steps.filter(({ report_id }) => report_id === report.id),
    })),
    failed: reports
      .filter(({ status }) => status === "failed")
      .slice(0, FAILED_SHOWN)
      .map((report) => ({ id: report.id, title: reportTitle(report), query: report.query })),
  };
}

async function loadSteps(reportIds: string[]): Promise<StepRow[]> {
  if (reportIds.length === 0) return [];
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("report_steps").select("*").in("report_id", reportIds);
  return data ?? [];
}

/** How long this user's latest reports took, in seconds. Null until they have one. */
export async function loadUsualSeconds(userId: string): Promise<number | null> {
  const supabase = await createServerSupabase();
  const [{ data }, completed] = await Promise.all([
    supabase
      .from("reports")
      .select("id, created_at")
      .eq("user_id", userId)
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(TIMED_REPORTS),
    loadCompletionTimes(),
  ]);
  const seconds = (data ?? [])
    .flatMap(({ id, created_at }) => {
      const finished = completed.get(id);
      return finished ? [(Date.parse(finished) - Date.parse(created_at)) / 1000] : [];
    })
    .sort((a, b) => a - b);
  return seconds[Math.floor(seconds.length / 2)] ?? null;
}
