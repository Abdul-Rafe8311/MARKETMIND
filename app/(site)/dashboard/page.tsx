import type { Metadata } from "next";
import Link from "next/link";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { ResearchForm } from "@/components/research-form";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { WatchList } from "@/components/watch-list";
import { monthlyPrice, PLANS, reportsLeft, unlockingPlan, type PaidPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { reportTitle } from "@/lib/report-title";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Plan, ProfileRow, ReportRow } from "@/lib/supabase/types";
import { pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Your reports" };

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };
type ReportSummary = Pick<ReportRow, "id" | "query" | "result" | "status" | "verdict" | "score" | "created_at">;

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [{ q = "", upgraded }, profile, reports] = await Promise.all([searchParams, requireProfile(), loadReports()]);
  const unlocking = unlockingPlan(upgraded, profile.plan);
  const left = reportsLeft(profile);

  return (
    <PageShell>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <h1 className="label-type text-4xl sm:text-5xl">What do you want to sell?</h1>
      <div className="mt-5">{left > 0 ? <ResearchForm initialQuery={q} /> : <OutOfReports profile={profile} query={q} />}</div>
      <div className="mt-14 grid gap-10 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          {profile.plan === "max" && <WatchList />}
          <ReportList reports={reports} />
        </div>
        <PlanSummary profile={profile} left={left} />
      </div>
    </PageShell>
  );
}

async function loadReports(): Promise<ReportSummary[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, result, status, verdict, score, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Loading reports failed: ${error.message}`);
  return data;
}

function OutOfReports({ profile, query }: { profile: ProfileRow; query: string }) {
  const { plan } = profile;
  const resetDay = formatDate(profile.quota_resets_at);
  if (plan === "max") {
    return (
      <p className="bg-shelf p-5">
        You&apos;ve used all {PLANS.max.reports} reports this month. You get {PLANS.max.reports} more on {resetDay}.
      </p>
    );
  }
  const next = nextPlan(plan);
  const { name, reports } = PLANS[next];
  return (
    <div className="bg-ticket p-5 sm:p-8">
      <p className="label-type text-3xl text-balance">
        {query ? `Go ${name} to research ${query}` : `You've used this month's ${PLANS[plan].reports} ${plan === "free" ? "free " : ""}reports`}
      </p>
      <p className="mt-2 max-w-[60ch]">
        {next === "pro"
          ? `Pro gives you ${reports} full reports a month, with customer complaints, pricing and ad hooks in every one.`
          : `Max gives you ${reports} reports a month, plus profit margins, price watch and PDF export.`}{" "}
        Or wait for {PLANS[plan].reports} more on {resetDay}.
      </p>
      <div className="mt-5 max-w-xs">
        <UpgradeButton to={next} />
      </div>
    </div>
  );
}

function ReportList({ reports }: { reports: ReportSummary[] }) {
  return (
    <section>
      <h2 className="label-type text-3xl">Your reports</h2>
      {reports.length === 0 && <p className="mt-4 text-muted">Your reports will appear here. Enter a product above to start.</p>}
      <ul className="mt-3 divide-y divide-line">
        {reports.map((report) => (
          <li key={report.id}>
            <Link href={`/report/${report.id}`} className="flex items-center justify-between gap-4 py-4 hover:bg-shelf">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{reportTitle(report)}</span>
                <span className="text-sm text-muted">{formatDate(report.created_at)}</span>
              </span>
              <ReportStatus report={report} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReportStatus({ report }: { report: ReportSummary }) {
  if (report.verdict) return <VerdictBadge verdict={report.verdict} score={report.score} />;
  return <span className="text-muted">{report.status === "running" ? "Researching" : "Didn't finish"}</span>;
}

function PlanSummary({ profile, left }: { profile: ProfileRow; left: number }) {
  const { plan } = profile;
  return (
    <aside className="self-start bg-shelf p-5">
      <h2 className="text-xl font-bold">{PLANS[plan].name} plan</h2>
      <p className="mt-1">
        {pluralise(left, "report")} left of {PLANS[plan].reports} this month
      </p>
      {Date.parse(profile.quota_resets_at) > Date.now() && (
        <p className="text-sm text-muted">Resets {formatDate(profile.quota_resets_at)}</p>
      )}
      <div className="mt-4 space-y-2">
        {plan !== "max" && <UpgradeButton to={nextPlan(plan)} />}
        {plan !== "free" && <BillingButton variant="outline">Manage billing</BillingButton>}
      </div>
      <form action="/auth/signout" method="post" className="mt-2">
        <button className="min-h-11 underline underline-offset-4">Sign out</button>
      </form>
    </aside>
  );
}

function UpgradeButton({ to }: { to: PaidPlan }) {
  return (
    <BillingButton plan={to}>
      Go {PLANS[to].name}, {monthlyPrice(to)}
    </BillingButton>
  );
}

const nextPlan = (plan: Plan): PaidPlan => (plan === "free" ? "pro" : "max");

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
