import { ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardStats } from "@/components/app/dashboard-stats";
import { FirstReport } from "@/components/app/first-report";
import { ReportGrid } from "@/components/app/report-history";
import { SavedPanel } from "@/components/app/saved-panel";
import { StartResearch } from "@/components/app/start-research";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { unlockingPlan } from "@/lib/plans";
import { requireProfile, requireUserId } from "@/lib/profile";
import { loadReportStats, loadReportSummaries, type ReportSummary } from "@/lib/report-summary";
import { loadTasks } from "@/lib/tasks";
import type { ProfileRow } from "@/lib/supabase/types";
import { pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

const RECENT = 4;

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const userId = await requireUserId();
  const [{ q = "", upgraded }, profile, reports, stats, { active }] = await Promise.all([
    searchParams,
    requireProfile(),
    loadReportSummaries(userId, RECENT),
    loadReportStats(userId),
    loadTasks(userId),
  ]);
  const unlocking = unlockingPlan(upgraded, profile.plan);

  return (
    <PageShell>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-h1">Overview</h1>
        <Button asChild>
          <Link href="/new">
            <Plus aria-hidden className="size-5" />
            New research
          </Link>
        </Button>
      </div>
      {active.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 tone-brand rounded-3xl p-5">
          <p className="font-semibold">Researching {active.length === 1 ? active[0].title : pluralise(active.length, "product")}</p>
          <Button asChild >
            <Link href="/researching">Watch live</Link>
          </Button>
        </div>
      )}
      <Card className="mt-6 sm:p-8">
        <h2 className="type-h3 mb-4 ">What do you want to sell?</h2>
        <StartResearch profile={profile} query={q} />
      </Card>
      <div className="mt-4">
        <DashboardStats profile={profile} stats={stats} />
      </div>
      <div className="mt-12">{stats.total === 0 ? <FirstReport /> : <RecentReports reports={reports} total={stats.total} profile={profile} />}</div>
    </PageShell>
  );
}

type RecentReportsProps = { reports: ReportSummary[]; total: number; profile: ProfileRow };

function RecentReports({ reports, total, profile }: RecentReportsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="type-h3">Recent research</h2>
          <Link href="/reports" className="group inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
            See all {total}
            <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
        <ReportGrid reports={reports} className="xl:grid-cols-2" />
      </section>
      <Suspense fallback={<Skeleton className="h-52" />}>
        <SavedPanel profile={profile} />
      </Suspense>
    </div>
  );
}
