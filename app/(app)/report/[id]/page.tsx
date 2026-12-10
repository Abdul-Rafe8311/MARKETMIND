import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/page-shell";
import { CompetitorSection } from "@/components/report/competitor-section";
import { InsightsSections } from "@/components/report/insights-sections";
import { LiveReport } from "@/components/report/live-report";
import { LockedInsights } from "@/components/report/locked-insights";
import { MarketplaceChecklist } from "@/components/report/marketplace-checklist";
import { MarketSection } from "@/components/report/market-section";
import { MaxOffer } from "@/components/report/max-offer";
import { Notes } from "@/components/report/notes";
import { PriceWatch } from "@/components/report/price-watch";
import { SectionNav } from "@/components/report/section-nav";
import { VerdictTicket } from "@/components/report/verdict-ticket";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { Button } from "@/components/ui/button";
import { includesPlan, unlockingPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { LOCKED_SECTIONS, PAID_SECTIONS } from "@/lib/report-sections";
import { reportTitle } from "@/lib/report-title";
import { insightsSchema, marginSchema, reportResultSchema, type Insights, type Margin } from "@/lib/schemas/report";
import { loadSavedLinks } from "@/lib/saved";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ProfileRow, ReportRow, StepRow } from "@/lib/supabase/types";

export const metadata: Metadata = { title: "Report" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

// Longer than the pipeline is allowed to run, so anything older has died.
const STALE_AFTER_MS = 6 * 60 * 1000;

type ReportPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ upgraded?: string }> };

export default async function ReportPage({ params, searchParams }: ReportPageProps) {
  const [{ id }, { upgraded }, profile] = await Promise.all([params, searchParams, requireProfile()]);
  if (!z.uuid().safeParse(id).success) notFound();
  const report = await loadReport(id, profile.id);
  const unlocking = unlockingPlan(upgraded, profile.plan);

  return (
    <PageShell>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <h1 className="label-type mb-5 text-3xl break-words text-balance sm:text-4xl">{reportTitle(report)}: should you sell it?</h1>
      <ReportBody report={report} profile={profile} />
    </PageShell>
  );
}

async function ReportBody({ report, profile }: { report: ReportRow; profile: ProfileRow }) {
  const { plan } = profile;
  if (report.status === "running") {
    return <LiveReport reportId={report.id} startedAt={report.created_at} initialSteps={await loadSteps(report.id)} />;
  }

  const result = reportResultSchema.safeParse(report.result);
  if (report.status === "failed" || !result.success || !report.verdict || report.score === null) {
    return <FailedReport query={report.query} />;
  }

  const { market, competitors, scans, trend, reason, notes, complaintCount, praiseCount } = result.data;
  const isPaid = includesPlan(plan, "pro");
  const [insights, savedLinks] = isPaid
    ? await Promise.all([loadInsights(report.id), loadSavedLinks(profile.id)])
    : [null, []];
  return (
    <>
      <SectionNav sections={insights ? PAID_SECTIONS : LOCKED_SECTIONS} />
      <VerdictTicket verdict={report.verdict} score={report.score} reason={reason} />
      {includesPlan(plan, "max") && (
        <Button asChild variant="outline" className="mt-5">
          <a href={`/api/reports/${report.id}/pdf`}>Download PDF</a>
        </Button>
      )}
      <MarketSection
        market={market}
        competitors={competitors}
        trend={trend}
        suggestedPrice={insights?.content.strategy.suggestedPrice}
      />
      <MarketplaceChecklist scans={scans} />
      <CompetitorSection competitors={competitors} saving={{ reportId: report.id, savedLinks, locked: !isPaid }} />
      {!isPaid && <LockedInsights reportId={report.id} complaintCount={complaintCount} praiseCount={praiseCount} />}
      {insights && <InsightsSections insights={insights.content} margin={insights.margin} />}
      {isPaid && !insights && (
        <p id="strategy" className="mt-14 scroll-mt-20">Customer reviews and strategy couldn&apos;t be loaded. Reload to try again.</p>
      )}
      {insights && (includesPlan(plan, "max") ? <PriceWatch reportId={report.id} /> : <MaxOffer reportId={report.id} />)}
      <Notes notes={notes} />
    </>
  );
}

type PaidContent = { content: Insights; margin: Margin | null };

/** Row-level security returns insights to Pro and Max, and a margin only to Max. */
async function loadInsights(reportId: string): Promise<PaidContent | null> {
  const supabase = await createServerSupabase();
  const [insightsRow, marginRow] = await Promise.all([
    supabase.from("report_insights").select("content").eq("report_id", reportId).maybeSingle(),
    supabase.from("report_margins").select("content").eq("report_id", reportId).maybeSingle(),
  ]);
  const insights = insightsSchema.safeParse(insightsRow.data?.content);
  if (!insights.success) return null;
  return { content: insights.data, margin: marginSchema.safeParse(marginRow.data?.content).data ?? null };
}

function FailedReport({ query }: { query: string }) {
  return (
    <div className="bg-shelf p-5 sm:p-8">
      <p className="text-xl font-bold">This research didn&apos;t finish, so it won&apos;t count towards your limit.</p>
      <p className="mt-2 mb-5 max-w-[60ch]">
        We may not have found anyone selling this. A shorter, more general product name usually works.
      </p>
      <Button asChild>
        <Link href={`/new?q=${encodeURIComponent(query)}`}>Try again</Link>
      </Button>
    </div>
  );
}

async function loadReport(id: string, userId: string): Promise<ReportRow> {
  const supabase = await createServerSupabase();
  const { data: report } = await supabase.from("reports").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!report) notFound();

  const isStale = report.status === "running" && Date.now() - Date.parse(report.created_at) > STALE_AFTER_MS;
  if (!isStale) return report;

  await createAdminSupabase().rpc("fail_report", { p_report_id: id });
  return { ...report, status: "failed" };
}

async function loadSteps(reportId: string): Promise<StepRow[]> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("report_steps").select("*").eq("report_id", reportId);
  return data ?? [];
}
