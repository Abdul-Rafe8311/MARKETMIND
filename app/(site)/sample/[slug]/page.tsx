import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompetitorSection } from "@/components/report/competitor-section";
import { InsightsSections } from "@/components/report/insights-sections";
import { MarketSection } from "@/components/report/market-section";
import { CurrencyProvider } from "@/components/report/currency-context";
import { ReportHero } from "@/components/report/report-hero";
import { SectionNav } from "@/components/report/section-nav";
import { SourcesSection } from "@/components/report/sources-section";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";
import { tabClass } from "@/components/ui/tabs";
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
  const { market, competitors } = result;
  const { suggestedPrice } = insights.strategy;

  return (
    <main>
      <CurrencyProvider original={result.currency} initial={result.currency} rates={null} reportId={sample.slug}>
      <ReportHero
        title={sample.name}
        date={SAMPLES_DATE}
        market={market}
        country={result.country}
        verdict={verdict}
        score={score}
        reason={result.reason}
        before={<SampleTabs current={sample.slug} />}
      />
      <SectionNav sections={PAID_SECTIONS} />
      <MarketSection market={market} competitors={competitors} trend={result.trend} suggestedPrice={suggestedPrice} />
      <CompetitorSection competitors={competitors} suggestedPrice={suggestedPrice} />
      <InsightsSections insights={insights} margin={margin} />
      <SourcesSection scans={result.scans} insights={insights} notes={result.notes} />
      </CurrencyProvider>
      <Section tone="brand">
        <SectionHeader title="Now try yours" intro={`You get ${PLANS.free.reports} free reports a month.`} />
        <Button asChild size="lg">
          <Link href="/dashboard">Research a product</Link>
        </Button>
      </Section>
    </main>
  );
}

/** Says it's a sample, and links to the others. */
function SampleTabs({ current }: { current: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <nav aria-label="Sample reports" className="flex max-w-full flex-wrap gap-1">
        {SAMPLES.map(({ slug, name }) => (
          <Link key={slug} href={`/sample/${slug}`} aria-current={slug === current ? "page" : undefined} className={tabClass(slug === current)}>
            {name}
          </Link>
        ))}
      </nav>
      <p className="text-muted">
        Real reports, with everything unlocked.{" "}
        <Link href="/pricing" className="font-semibold text-ink underline underline-offset-4">
          See what each plan includes
        </Link>
      </p>
    </div>
  );
}
