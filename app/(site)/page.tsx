import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PriceShelf } from "@/components/report/price-shelf";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { ResearchField } from "@/components/research-field";
import { Button } from "@/components/ui/button";
import { monthlyPrice, PLANS } from "@/lib/plans";
import { SAMPLES, SAMPLES_DATE } from "@/lib/samples";
import { formatCount, formatPrice } from "@/lib/utils";

const [HERO_SAMPLE] = SAMPLES;

const AGENTS = [
  { name: "Search", job: "Scans Amazon, Walmart, eBay, Target, Etsy and Shopify stores at once." },
  { name: "Competitors", job: "Compares prices, ratings and review counts, and drops the look-alikes." },
  { name: "Reviews", job: "Reads what buyers say on Reddit and review sites, and pulls out what they hate." },
  { name: "Strategist", job: "Weighs it all into GO, RISKY or NO-GO, with a price and a plan to win." },
];

export default function HomePage() {
  return (
    <main>
      <Hero />
      <div className="mx-auto max-w-[1080px] px-4 pb-20 sm:px-6">
        <SampleReport />
        <HowItWorks />
        <PricingTeaser />
      </div>
    </main>
  );
}

function Hero() {
  return (
    <section className="bg-ticket">
      <div className="mx-auto grid max-w-[1080px] items-center gap-8 px-4 pt-8 pb-10 sm:px-6 sm:pt-14 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div>
          <h1 className="label-type text-6xl text-balance sm:text-8xl">Should you sell it?</h1>
          <p className="mt-4 max-w-[46ch] text-lg leading-snug sm:text-xl">
            Type a product. In about a minute, AI checks the competition and tells you <strong>GO</strong>,{" "}
            <strong>RISKY</strong> or <strong>NO-GO</strong>.
          </p>
          <form action="/dashboard" className="mt-6">
            <ResearchField />
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button asChild variant="outline">
              <Link href={`/sample/${HERO_SAMPLE.slug}`}>Try a sample</Link>
            </Button>
            <span className="text-sm sm:text-base">No sign-up for samples. {PLANS.free.reports} free reports a month.</span>
          </div>
        </div>
        <HeroSample />
      </div>
    </section>
  );
}

/** What you get, shown before you ask for it. */
function HeroSample() {
  const { slug, name, report } = HERO_SAMPLE;
  const { verdict, score, result, insights } = report;
  const facts = [
    ["Competing listings", formatCount(result.market.competitorCount)],
    ["Typical price", formatPrice(result.market.medianPrice)],
    ["Sell it for", formatPrice(insights.strategy.suggestedPrice)],
  ];
  return (
    <Link
      href={`/sample/${slug}`}
      className="ticket-shape group block animate-rise bg-paper p-6 transition-transform duration-200 hover:-translate-y-1"
    >
      <span className="block font-semibold">{name}</span>
      <span className="mt-2 block">
        <VerdictBadge verdict={verdict} score={score} className="text-6xl" />
      </span>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {facts.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="label-type text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <span className="mt-4 flex items-center gap-2 font-semibold">
        See the full report
        <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

function SampleReport() {
  const { name, report } = HERO_SAMPLE;
  return (
    <section className="pt-12">
      <h2 className="label-type text-4xl">See every rival&apos;s price at a glance</h2>
      <p className="mt-2 text-muted">
        {name} prices, from a real report on {SAMPLES_DATE}.
      </p>
      <div className="mt-6">
        <PriceShelf competitors={report.result.competitors} market={report.result.market} suggestedPrice={report.insights.strategy.suggestedPrice} />
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-4">
        <span>Full samples:</span>
        {SAMPLES.map(({ slug, name }) => (
          <Link key={slug} href={`/sample/${slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {name}
          </Link>
        ))}
      </p>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="mt-20">
      <h2 className="label-type text-4xl">Four agents, one answer</h2>
      <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {AGENTS.map((agent, index) => (
          <li key={agent.name} className="border-t-8 border-ink pt-3">
            <p className="label-type text-2xl">
              {index + 1}. {agent.name}
            </p>
            <p className="mt-2">{agent.job}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PricingTeaser() {
  return (
    <section className="ticket-shape mt-20 bg-ink p-6 text-paper sm:p-10">
      <h2 className="label-type max-w-[18ch] text-4xl sm:text-5xl">Cheaper than one bad ad test</h2>
      <p className="mt-4 max-w-[55ch] text-lg">
        You get {PLANS.free.reports} free reports a month. Pro is {monthlyPrice("pro")} for {PLANS.pro.reports} full reports, with customer
        complaints, launch pricing and ad hooks. Max adds profit margins, price watch and PDFs.
      </p>
      <Button asChild variant="ticket" className="mt-6">
        <Link href="/pricing">See pricing</Link>
      </Button>
    </section>
  );
}
