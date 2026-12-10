import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { CompetitorSection } from "@/components/report/competitor-section";
import { InsightsSections } from "@/components/report/insights-sections";
import { MarketSection } from "@/components/report/market-section";
import { Notes } from "@/components/report/notes";
import { ProductHeader } from "@/components/report/product-header";
import { SectionNav } from "@/components/report/section-nav";
import { SourcesSection } from "@/components/report/sources-section";
import { VerdictReveal } from "@/components/report/verdict-reveal";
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
      <ProductHeader
        title={sample.name}
        date={SAMPLES_DATE}
        market={result.market}
        image={result.competitors.find(({ image }) => image)?.image}
      />
      <SectionNav sections={PAID_SECTIONS} />
      <VerdictReveal verdict={verdict} score={score} reason={result.reason} />
      <MarketSection market={result.market} competitors={result.competitors} trend={result.trend} suggestedPrice={insights.strategy.suggestedPrice} />
      <CompetitorSection competitors={result.competitors} suggestedPrice={insights.strategy.suggestedPrice} />
      <InsightsSections insights={insights} margin={margin} />
      <SourcesSection scans={result.scans} insights={insights} />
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
