"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { marketFindingsSchema, scanProgressSchema } from "@/lib/schemas/report";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { StepRow } from "@/lib/supabase/types";
import { CompetitorSection } from "./competitor-section";
import { LiveScan } from "./live-scan";
import { MarketSection } from "./market-section";

const POLL_MS = 5000;
// By now the server treats an unfinished report as failed, so ask it again.
const GIVE_UP_MS = 6.5 * 60 * 1000;

type LiveReportProps = { reportId: string; startedAt: string; initialSteps: StepRow[] };

/** Follows a running report, showing findings as each agent delivers them. */
export function LiveReport({ reportId, startedAt, initialSteps }: LiveReportProps) {
  const steps = useLiveSteps(reportId, initialSteps);
  const seconds = useSecondsSince(startedAt);
  const outputOf = (agent: StepRow["agent"]) => steps.find((step) => step.agent === agent)?.output;
  const progress = scanProgressSchema.safeParse(outputOf("search"));
  const findings = marketFindingsSchema.safeParse(outputOf("competitors"));

  return (
    <>
      <LiveScan steps={steps} scans={progress.data?.scans ?? []} seconds={seconds} />
      {findings.success && (
        <div className="animate-rise">
          <MarketSection market={findings.data.market} competitors={findings.data.competitors} trend={null} />
          <CompetitorSection competitors={findings.data.competitors} />
        </div>
      )}
    </>
  );
}

function useSecondsSince(startedAt: string): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - Date.parse(startedAt)) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return seconds;
}

/** Listens over Realtime, and polls as well in case the socket is blocked. */
function useLiveSteps(reportId: string, initialSteps: StepRow[]): StepRow[] {
  const router = useRouter();
  const [steps, setSteps] = useState(initialSteps);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    let finished = false;

    async function refresh() {
      const [{ data: rows }, { data: report }] = await Promise.all([
        supabase.from("report_steps").select("*").eq("report_id", reportId),
        supabase.from("reports").select("status").eq("id", reportId).maybeSingle(),
      ]);
      if (finished) return;
      if (rows) setSteps(rows);
      if (report && report.status !== "running") {
        finished = true;
        router.refresh();
      }
    }

    const channel = supabase
      .channel(`report-${reportId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "report_steps", filter: `report_id=eq.${reportId}` },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "reports", filter: `id=eq.${reportId}` },
        refresh,
      )
      .subscribe(refresh);
    const timer = setInterval(refresh, POLL_MS);
    const giveUp = setTimeout(() => router.refresh(), GIVE_UP_MS);

    return () => {
      finished = true;
      clearInterval(timer);
      clearTimeout(giveUp);
      void supabase.removeChannel(channel);
    };
  }, [reportId, router]);

  return steps;
}
