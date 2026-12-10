import { ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DashboardStats } from "@/components/app/dashboard-stats";
import { FirstReport } from "@/components/app/first-report";
import { ReportGrid } from "@/components/app/report-history";
import { SavedPanel } from "@/components/app/saved-panel";
import { StartResearch } from "@/components/app/start-research";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { unlockingPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { countReports } from "@/lib/report-stats";
import { loadReportSummaries, type ReportSummary } from "@/lib/report-summary";
import { loadTasks } from "@/lib/tasks";
import type { ProfileRow } from "@/lib/supabase/types";
import { pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

const RECENT = 4;

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [{ q = "", upgraded }, profile] = await Promise.all([searchParams, requireProfile()]);
  const [reports, { active }] = await Promise.all([loadReportSummaries(profile.id), loadTasks(profile.id)]);
  const unlocking = unlockingPlan(upgraded, profile.plan);

  return (
    <PageShell>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <div className="flex items-center justify-between gap-4">
        <h1 className="label-type text-4xl sm:text-5xl">Overview</h1>
        <Button asChild>
          <Link href="/new">
            <Plus aria-hidden className="size-5" />
            New research
          </Link>
        </Button>
      </div>
      {active.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ticket bg-card p-4">
          <p className="font-semibold">Researching {active.length === 1 ? active[0].title : pluralise(active.length, "product")}</p>
          <Button asChild variant="ticket">
            <Link href="/researching">Watch live</Link>
          </Button>
        </div>
      )}
      <div className="mt-6 rounded-2xl border border-edge bg-linear-to-br from-hero to-card p-5 sm:p-8">
        <h2 className="label-type mb-4 text-3xl text-balance sm:text-4xl">What do you want to sell?</h2>
        <StartResearch profile={profile} query={q} />
      </div>
      <div className="mt-4">
        <DashboardStats profile={profile} stats={countReports(reports)} />
      </div>
      <div className="mt-12">{reports.length === 0 ? <FirstReport /> : <RecentReports reports={reports} profile={profile} />}</div>
    </PageShell>
  );
}

type RecentReportsProps = { reports: ReportSummary[]; profile: ProfileRow };

function RecentReports({ reports, profile }: RecentReportsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="label-type text-3xl">Recent research</h2>
          <Link href="/reports" className="group inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
            See all {reports.length}
            <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
        <ReportGrid reports={reports.slice(0, RECENT)} className="xl:grid-cols-2" />
      </section>
      <SavedPanel profile={profile} />
    </div>
  );
}
