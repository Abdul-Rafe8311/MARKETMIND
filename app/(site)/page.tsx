import Link from "next/link";
import { PriceShelf } from "@/components/report/price-shelf";
import { VerdictTicket } from "@/components/report/verdict-ticket";
import { ResearchField } from "@/components/research-field";
import { Button } from "@/components/ui/button";
import { monthlyPrice, PLANS } from "@/lib/plans";
import { SAMPLES, SAMPLES_DATE } from "@/lib/samples";

const AGENTS = [
  { name: "Search", job: "Scans Amazon, Walmart, eBay, Target, Etsy, Shopify stores and AliExpress at once." },
  { name: "Competitors", job: "Compares prices, ratings and best-seller ranks, and drops the look-alikes." },
  { name: "Reviews", job: "Reads what buyers say on Amazon and Reddit, and pulls out what they hate." },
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
      <div className="mx-auto max-w-[1080px] px-4 pt-10 pb-8 sm:px-6 sm:pt-16 sm:pb-12">
        <h1 className="label-type text-6xl sm:text-8xl">Should you sell it?</h1>
        <p className="mt-4 max-w-[52ch] text-lg leading-snug sm:text-xl">
          Type a product. Four AI agents check the competition, prices and customer complaints, then give you a straight
          answer in about a minute.
        </p>
        <form action="/dashboard" className="mt-6 max-w-3xl">
          <ResearchField />
        </form>
        <p className="mt-2 flex flex-wrap items-center gap-x-3">
          <span>{PLANS.free.reports} free reports a month. Try a sample:</span>
          {SAMPLES.map(({ slug, name }) => (
            <Link
              key={slug}
              href={`/sample/${slug}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {name}
            </Link>
          ))}
        </p>
      </div>
    </section>
  );
}

function SampleReport() {
  const [{ slug, name, report }] = SAMPLES;
  const { verdict, score, result } = report;
  return (
    <section className="pt-10">
      <h2 className="mb-4 text-xl font-bold">Sample report: {name.toLowerCase()}</h2>
      <VerdictTicket verdict={verdict} score={score} reason={result.reason} />
      <div className="mt-8">
        <PriceShelf competitors={result.competitors} market={result.market} />
      </div>
      <p className="mt-1 text-sm text-muted">Real results from {SAMPLES_DATE}.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link href={`/sample/${slug}`}>Read the full sample</Link>
      </Button>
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
