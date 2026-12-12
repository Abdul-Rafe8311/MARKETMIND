import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CurrencyProvider } from "@/components/report/currency-context";
import { CurrencySwitch } from "@/components/report/currency-switch";
import { CompetitorSection } from "@/components/report/competitor-section";
import { InsightsSections } from "@/components/report/insights-sections";
import { LockedInsights } from "@/components/report/locked-insights";
import { EmailButton } from "@/components/report/email-button";
import { PdfButton } from "@/components/report/pdf-button";
import { MarketSection } from "@/components/report/market-section";
import { MaxOffer } from "@/components/report/max-offer";
import { PriceWatch } from "@/components/report/price-watch";
import { ReportHero } from "@/components/report/report-hero";
import { SectionNav } from "@/components/report/section-nav";
import { SourcesSection } from "@/components/report/sources-section";
import { UnlockingNotice } from "@/components/unlocking-notice";
import { Button } from "@/components/ui/button";
import { PageHero, Section } from "@/components/ui/section";
import { currencyOf } from "@/lib/countries";
import { getRates } from "@/lib/rates";
import { includesPlan, unlockingPlan, type PaidPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { LOCKED_SECTIONS, PAID_SECTIONS } from "@/lib/report-sections";
import { reportTitle } from "@/lib/report-title";
import { insightsSchema, marginSchema, reportResultSchema, type Insights, type Margin } from "@/lib/schemas/report";
import { loadSavedLinks } from "@/lib/saved";
import { createServerSupabase } from "@/lib/supabase/server";
import { failIfStale } from "@/lib/tasks";
import type { ProfileRow, ReportRow } from "@/lib/supabase/types";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Report" };

// Never cached: every visitor sees only their own reports.
export const dynamic = "force-dynamic";

type ReportPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ upgraded?: string }> };

export default async function ReportPage({ params, searchParams }: ReportPageProps) {
  const [{ id }, { upgraded }, profile] = await Promise.all([params, searchParams, requireProfile()]);
  if (!z.uuid().safeParse(id).success) redirect("/reports");
  const report = await loadReport(id, profile.id);
  if (report.status === "running") redirect(`/researching?task=${id}`);

  return (
    <main>
      <ReportBody report={report} profile={profile} before={<BackLink unlocking={unlockingPlan(upgraded, profile.plan)} />} />
    </main>
  );
}

function BackLink({ unlocking }: { unlocking: PaidPlan | null }) {
  return (
    <>
      {unlocking && <UnlockingNotice plan={unlocking} />}
      <Link href="/reports" className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
        <ArrowLeft aria-hidden className="size-5" />
        Your reports
      </Link>
    </>
  );
}

type ReportBodyProps = { report: ReportRow; profile: ProfileRow; before: ReactNode };

async function ReportBody({ report, profile, before }: ReportBodyProps) {
  const { plan } = profile;
  const title = reportTitle(report);
  const result = reportResultSchema.safeParse(report.result);
  if (report.status === "failed" || !result.success || !report.verdict || report.score === null) {
    return (
      <>
        <PageHero title={`${title}: should you sell it?`} before={before} />
        <FailedReport query={report.query} />
      </>
    );
  }

  const { market, competitors, scans, trend, reason, notes, complaintCount, praiseCount, country, currency } = result.data;
  const isPaid = includesPlan(plan, "pro");
  const isMax = includesPlan(plan, "max");
  const [[insights, savedLinks], rates] = await Promise.all([
    isPaid ? Promise.all([loadInsights(report.id), loadSavedLinks(profile.id)]) : [null, []],
    getRates(),
  ]);
  const suggestedPrice = insights?.content.strategy.suggestedPrice;
  return (
    <CurrencyProvider original={currency} initial={currencyOf(country)} rates={rates} reportId={report.id}>
      <ReportHero
        title={title}
        date={formatDate(report.created_at)}
        market={market}
        country={country}
        verdict={report.verdict}
        score={report.score}
        reason={reason}
        before={before}
        actions={
          <div className="flex flex-wrap items-start gap-3">
            <CurrencySwitch />
            {isMax && <PdfButton reportId={report.id} />}
            {isPaid && <EmailButton reportId={report.id} />}
          </div>
        }
      />
      <SectionNav sections={insights ? PAID_SECTIONS : LOCKED_SECTIONS} />
      <MarketSection market={market} competitors={competitors} trend={trend} suggestedPrice={suggestedPrice} />
      <CompetitorSection competitors={competitors} saving={{ reportId: report.id, savedLinks, locked: !isPaid }} suggestedPrice={suggestedPrice} />
      {!isPaid && <LockedInsights reportId={report.id} complaintCount={complaintCount} praiseCount={praiseCount} />}
      {insights && <InsightsSections insights={insights.content} margin={insights.margin} />}
      {isPaid && !insights && (
        <Section id="strategy" tone="blush">
          <p>Customer reviews and strategy couldn&apos;t be loaded. Reload to try again.</p>
        </Section>
      )}
      <SourcesSection scans={scans} insights={insights?.content} notes={notes} />
      {insights && (isMax ? <PriceWatch reportId={report.id} /> : <MaxOffer reportId={report.id} />)}
    </CurrencyProvider>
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
    <Section>
      <p className="type-lead font-semibold">This research didn&apos;t finish, so it won&apos;t count towards your limit.</p>
      <p className="mt-2 mb-5 max-w-[60ch]">We may not have found anyone selling this. A shorter, more general product name usually works.</p>
      <Button asChild>
        <Link href={`/new?q=${encodeURIComponent(query)}`}>Try again</Link>
      </Button>
    </Section>
  );
}

async function loadReport(id: string, userId: string): Promise<ReportRow> {
  const supabase = await createServerSupabase();
  const { data: report } = await supabase.from("reports").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  // An old or wrong link, or someone else's report: nothing to show, so back to the history.
  if (!report) redirect("/reports");
  return failIfStale(report);
}
