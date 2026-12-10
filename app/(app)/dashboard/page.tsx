import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FirstReport } from "@/components/app/first-report";
import { ReportGrid } from "@/components/app/report-history";
import { StartResearch } from "@/components/app/start-research";
import { UpgradeButton } from "@/components/app/upgrade-button";
import { PageShell } from "@/components/page-shell";
import { ReportsMeter } from "@/components/reports-meter";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { WatchList } from "@/components/watch-list";
import { nextPlan, PLANS, reportsLeft, unlockingPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { loadReportSummaries, type ReportSummary } from "@/lib/report-summary";
import type { ProfileRow } from "@/lib/supabase/types";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

const RECENT = 6;

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [{ q = "", upgraded }, profile] = await Promise.all([searchParams, requireProfile()]);
  const reports = await loadReportSummaries(profile.id);
  const unlocking = unlockingPlan(upgraded, profile.plan);

  return (
    <PageShell>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <h1 className="label-type text-4xl sm:text-5xl">What do you want to sell?</h1>
          <div className="mt-5">
            <StartResearch profile={profile} query={q} />
          </div>
        </div>
        <PlanSummary profile={profile} />
      </div>
      <div className="mt-12">
        {profile.plan === "max" && <WatchList />}
        {reports.length === 0 ? <FirstReport /> : <RecentReports reports={reports} />}
      </div>
    </PageShell>
  );
}

function RecentReports({ reports }: { reports: ReportSummary[] }) {
  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className="label-type text-3xl">Recent reports</h2>
        <Link href="/reports" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
          See all {reports.length}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ReportGrid reports={reports.slice(0, RECENT)} />
    </section>
  );
}

function PlanSummary({ profile }: { profile: ProfileRow }) {
  const { plan, quota_resets_at } = profile;
  return (
    <aside className="self-start bg-shelf p-5">
      <h2 className="font-bold">{PLANS[plan].name} plan</h2>
      <ReportsMeter plan={plan} left={reportsLeft(profile)} />
      {Date.parse(quota_resets_at) > Date.now() && (
        <p className="mt-2 text-sm text-muted">Resets {formatDate(quota_resets_at)}</p>
      )}
      {plan !== "max" && (
        <div className="mt-4">
          <UpgradeButton to={nextPlan(plan)} />
        </div>
      )}
    </aside>
  );
}
