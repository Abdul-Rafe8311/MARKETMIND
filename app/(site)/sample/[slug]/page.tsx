import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { CompetitorSection } from "@/components/report/competitor-section";
import { InsightsSections } from "@/components/report/insights-sections";
import { MarketplaceChecklist } from "@/components/report/marketplace-checklist";
import { MarketSection } from "@/components/report/market-section";
import { Notes } from "@/components/report/notes";
import { SectionNav } from "@/components/report/section-nav";
import { VerdictTicket } from "@/components/report/verdict-ticket";
import { Button } from "@/components/ui/button";
import { PAID_SECTIONS } from "@/lib/report-sections";
import { PLANS } from "@/lib/plans";
import { findSample, SAMPLES, SAMPLES_DATE } from "@/lib/samples";

type SamplePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SAMPLES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: SamplePageProps): Promise<Metadata> {
  const sample = findSample((await params).slug);
  return { title: sample ? `Sample report: ${sample.name}` : "Sample report" };
}

export default async function SamplePage({ params }: SamplePageProps) {
  const sample = findSample((await params).slug);
  if (!sample) notFound();
  const { verdict, score, result, insights, margin } = sample.report;

  return (
    <PageShell>
      <p className="mb-6 bg-shelf p-4">
        A real report from {SAMPLES_DATE}, with everything unlocked.{" "}
        <Link href="/pricing" className="underline underline-offset-4">
          See what each plan includes
        </Link>
      </p>
      <h1 className="label-type mb-5 text-3xl text-balance sm:text-4xl">{sample.name}: should you sell it?</h1>
      <SectionNav sections={PAID_SECTIONS} />
      <VerdictTicket verdict={verdict} score={score} reason={result.reason} />
      <MarketSection market={result.market} competitors={result.competitors} trend={result.trend} suggestedPrice={insights.strategy.suggestedPrice} />
      <MarketplaceChecklist scans={result.scans} />
      <CompetitorSection competitors={result.competitors} />
      <InsightsSections insights={insights} margin={margin} />
      <Notes notes={result.notes} />
      <div className="ticket-shape mt-14 bg-ticket p-6 text-on-ticket sm:p-8">
        <p className="label-type text-3xl">Now try yours</p>
        <p className="mt-2 mb-5">You get {PLANS.free.reports} free reports a month.</p>
        <Button asChild>
          <Link href="/dashboard">Research a product</Link>
        </Button>
      </div>
    </PageShell>
  );
}
