import type { Metadata } from "next";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { ReportCard, SampleCard, type ReportSummary } from "@/components/report-card";
import { ReportsMeter } from "@/components/reports-meter";
import { ResearchForm } from "@/components/research-form";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { WatchList } from "@/components/watch-list";
import { monthlyPrice, PLANS, reportsLeft, unlockingPlan, type PaidPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { SAMPLES } from "@/lib/samples";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Plan, ProfileRow } from "@/lib/supabase/types";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Your reports" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [{ q = "", upgraded }, profile] = await Promise.all([searchParams, requireProfile()]);
  const reports = await loadReports(profile.id);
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

async function loadReports(userId: string): Promise<ReportSummary[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, query, result, status, verdict, score, created_at")
    .eq("user_id", userId)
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
    <div className="bg-ticket p-5 text-on-ticket sm:p-8">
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
  if (reports.length === 0) return <NoReports />;
  return (
    <section>
      <h2 className="label-type text-3xl">Your reports</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {reports.map((report) => (
          <li key={report.id}>
            <ReportCard report={report} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function NoReports() {
  return (
    <section>
      <h2 className="label-type text-3xl">Your reports will appear here</h2>
      <p className="mt-2 max-w-[55ch]">
        Type a product above to get your first verdict in about a minute. Or see what you&apos;ll get:
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {SAMPLES.map(({ slug, name, report }) => (
          <li key={slug}>
            <SampleCard slug={slug} name={name} verdict={report.verdict} score={report.score} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PlanSummary({ profile, left }: { profile: ProfileRow; left: number }) {
  const { plan } = profile;
  return (
    <aside className="order-first self-start md:order-none bg-shelf p-5">
      <h2 className="text-xl font-bold">{PLANS[plan].name} plan</h2>
      <ReportsMeter plan={plan} left={left} />
      {profile.email && <p className="mt-2 text-sm break-words text-muted">Signed in as {profile.email}</p>}
      {Date.parse(profile.quota_resets_at) > Date.now() && (
        <p className="mt-2 text-sm text-muted">Resets {formatDate(profile.quota_resets_at)}</p>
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
