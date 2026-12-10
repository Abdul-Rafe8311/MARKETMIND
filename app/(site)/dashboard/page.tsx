import type { Metadata } from "next";
import Link from "next/link";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { ResearchForm } from "@/components/research-form";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { PRO_PRICE_USD, REPORT_LIMITS, reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { reportTitle } from "@/lib/report-title";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ProfileRow, ReportRow } from "@/lib/supabase/types";
import { pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Your reports" };

type DashboardProps = { searchParams: Promise<{ q?: string; upgraded?: string }> };
type ReportSummary = Pick<ReportRow, "id" | "query" | "result" | "status" | "verdict" | "score" | "created_at">;

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [{ q = "", upgraded }, profile, reports] = await Promise.all([searchParams, requireProfile(), loadReports()]);
  const left = reportsLeft(profile.plan, profile.reports_used);

  return (
    <PageShell>
      {upgraded && profile.plan === "free" && <UnlockingNotice />}
      <h1 className="label-type text-4xl sm:text-5xl">What do you want to sell?</h1>
      <div className="mt-5">{left > 0 ? <ResearchForm initialQuery={q} /> : <OutOfReports plan={profile.plan} query={q} />}</div>
      <div className="mt-14 grid gap-10 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_16rem]">
        <ReportList reports={reports} />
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

function OutOfReports({ plan, query }: { plan: ProfileRow["plan"]; query: string }) {
  if (plan === "pro") {
    return <p className="bg-shelf p-5">You&apos;ve used all 30 reports. You get 30 more when your plan renews.</p>;
  }
  return (
    <div className="bg-ticket p-5 sm:p-8">
      <p className="label-type text-3xl text-balance">
        {query ? `Go Pro to research ${query}` : "You've used your free report"}
      </p>
      <p className="mt-2 max-w-[60ch]">
        Pro gives you 30 reports a month, with customer complaints, pricing and ad hooks in every one.
      </p>
      <BillingButton action="checkout" className="mt-5 max-w-xs">
        Go Pro, ${PRO_PRICE_USD} a month
      </BillingButton>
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
  const isPro = profile.plan === "pro";
  return (
    <aside className="self-start bg-shelf p-5">
      <h2 className="text-xl font-bold">{isPro ? "Pro plan" : "Free plan"}</h2>
      <p className="mt-1">
        {pluralise(left, "report")} left of {REPORT_LIMITS[profile.plan]}
        {isPro && " this month"}
      </p>
      {isPro ? (
        <BillingButton action="portal" variant="outline" className="mt-4">
          Manage billing
        </BillingButton>
      ) : (
        <BillingButton action="checkout" variant="outline" className="mt-4">
          Go Pro, ${PRO_PRICE_USD} a month
        </BillingButton>
      )}
      <form action="/auth/signout" method="post" className="mt-2">
        <button className="min-h-11 underline underline-offset-4">Sign out</button>
      </form>
    </aside>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
