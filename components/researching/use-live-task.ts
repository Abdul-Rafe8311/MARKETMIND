"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { StepRow, Verdict } from "@/lib/supabase/types";

const POLL_MS = 4000;
// By now the server treats an unfinished report as failed, so ask it again.
const GIVE_UP_MS = 6.5 * 60 * 1000;

export type Outcome =
  | { status: "running" | "failed" }
  | { status: "done"; verdict: Verdict; score: number; reason: string };

/** Follows a running report over Realtime, and polls as well in case the socket is blocked. */
export function useLiveTask(reportId: string, initialSteps: StepRow[]): { steps: StepRow[]; outcome: Outcome } {
  const router = useRouter();
  const [steps, setSteps] = useState(initialSteps);
  const [outcome, setOutcome] = useState<Outcome>({ status: "running" });
  const isRunning = outcome.status === "running";

  useEffect(() => {
    if (!isRunning) return;
    const supabase = createBrowserSupabase();
    let stopped = false;

    async function refresh() {
      const [{ data: rows }, { data: report }] = await Promise.all([
        supabase.from("report_steps").select("*").eq("report_id", reportId),
        supabase.from("reports").select("status, verdict, score, reason:result->>reason").eq("id", reportId).maybeSingle(),
      ]);
      if (stopped) return;
      if (rows) setSteps(rows);
      if (!report || report.status === "running") return;
      const { status, verdict, score, reason } = report;
      setOutcome(status === "done" && verdict && score !== null ? { status, verdict, score, reason: reason ?? "" } : { status: "failed" });
    }

    const channel = supabase
      .channel(`task-${reportId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "report_steps", filter: `report_id=eq.${reportId}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reports", filter: `id=eq.${reportId}` }, refresh)
      .subscribe(refresh);
    const timer = setInterval(refresh, POLL_MS);
    const giveUp = setTimeout(() => router.refresh(), GIVE_UP_MS);

    return () => {
      stopped = true;
      clearInterval(timer);
      clearTimeout(giveUp);
      void supabase.removeChannel(channel);
    };
  }, [reportId, isRunning, router]);

  return { steps, outcome };
}
