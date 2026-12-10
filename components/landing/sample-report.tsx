import { Bookmark, LayoutDashboard, Star, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProductDither } from "@/components/login/product-dither";
import { VerdictTag } from "@/components/report/verdict-badge";
import { Button } from "@/components/ui/button";
import { EXAMPLE } from "@/lib/example-report";
import { cn, formatCount, formatPrice } from "@/lib/utils";
import { PriceBars } from "./demo";
import { ScoreDial } from "./score-dial";
import { Section, SectionHeading } from "./section";
import { TiltIn } from "./tilt-in";

const MENU: { label: string; Icon: LucideIcon }[] = [
  { label: "Report", Icon: LayoutDashboard },
  { label: "Saved", Icon: Bookmark },
  { label: "Trends", Icon: TrendingUp },
];

/** A whole report in one window, drawn rather than screenshotted so it stays sharp on every screen. */
export function SampleReport({ sampleHref }: { sampleHref: string }) {
  return (
    <Section id="sample-report" className="relative overflow-x-clip">
      <SectionHeading title="The whole market on one page">
        Who you&apos;re up against, what to charge and what buyers wish someone would fix.
      </SectionHeading>
      <div className="relative">
        <div aria-hidden className="absolute -inset-x-20 top-24 bottom-24 animate-drift rounded-full bg-ticket/30 blur-[140px]" />
        <TiltIn>
          <Window />
        </TiltIn>
      </div>
      <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted">A sample with made-up data. Want one we ran for real?</p>
        <Button asChild>
          <Link href={sampleHref}>Open a real report</Link>
        </Button>
      </div>
    </Section>
  );
}

function Window() {
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-edge bg-paper shadow-[0_60px_120px_-40px] shadow-ticket/60 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <div aria-hidden className="hidden flex-col gap-1 border-r border-line bg-panel p-4 lg:flex">
        <p className="label-type mb-6 px-3 py-2 text-xl">MarketMind</p>
        {MENU.map(({ label, Icon }, index) => (
          <span key={label} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold", index === 0 ? "bg-ticket text-on-ticket" : "text-muted")}>
            <Icon className="size-4.5" />
            {label}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-6">
        <header className="flex items-center justify-between gap-4 sm:col-span-2 xl:col-span-6">
          <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{EXAMPLE.product}</h3>
          <span className="rounded-full border border-edge px-3 py-1 text-sm whitespace-nowrap">Sample data</span>
        </header>
        <ProductPanel />
        <VerdictPanel />
        <Panel title="Competitor prices" className="xl:col-span-3">
          <PriceBars labelled className="mt-4 h-52" />
        </Panel>
        <Panel title="Top competitors" className="xl:col-span-3">
          <Competitors />
        </Panel>
        <Panel title="What buyers complain about" className="xl:col-span-3">
          <ul className="mt-3 space-y-3">
            {EXAMPLE.complaints.map(({ theme, quote }) => (
              <li key={theme} className="border-l-2 border-nogo pl-3">
                <p className="font-semibold">{theme}</p>
                <p className="text-sm text-muted">&ldquo;{quote}&rdquo;</p>
              </li>
            ))}
          </ul>
        </Panel>
        <MoneyPanels />
      </div>
    </div>
  );
}

function Panel({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-shelf p-5", className)}>
      <h4 className="text-sm font-semibold text-muted">{title}</h4>
      {children}
    </section>
  );
}

function ProductPanel() {
  return (
    <div className="relative min-h-60 overflow-hidden rounded-2xl border border-line xl:col-span-2">
      <ProductDither className="absolute inset-0 [--panel:var(--paper)]" />
    </div>
  );
}

function VerdictPanel() {
  const facts = [
    ["Listings found", formatCount(EXAMPLE.listings)],
    ["Typical price", formatPrice(EXAMPLE.typicalPrice)],
    ["Rival reviews", formatCount(EXAMPLE.reviews)],
  ];
  return (
    <section className="flex flex-col justify-between gap-6 rounded-2xl border border-ticket/50 bg-linear-to-br from-hero to-shelf p-5 sm:p-6 xl:col-span-4">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-[34ch]">
          <VerdictTag verdict={EXAMPLE.verdict} className="py-2.5 pr-7 pl-4 text-5xl" />
          <p className="mt-4 text-lg leading-snug">{EXAMPLE.reason}</p>
        </div>
        <ScoreDial score={EXAMPLE.score} />
      </div>
      <dl className="grid grid-cols-3 gap-3 border-t border-edge pt-4">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Competitors() {
  return (
    <table className="mt-2 w-full text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">Product</th>
          <th scope="col">Rating</th>
          <th scope="col">Reviews</th>
          <th scope="col">Price</th>
        </tr>
      </thead>
      <tbody>
        {EXAMPLE.competitors.map(({ name, price, rating, reviews }) => (
          <tr key={name} className="border-b border-line last:border-0">
            <th scope="row" className="py-2.5 pr-2 text-left font-semibold">
              {name}
            </th>
            <td className="pr-3 whitespace-nowrap">
              <Star aria-hidden className="mr-1 inline size-3.5 fill-current align-[-0.1em] text-glow" />
              {rating}
            </td>
            <td className="hidden pr-3 text-right text-muted tabular-nums sm:table-cell">{formatCount(reviews)}</td>
            <td className="text-right font-semibold tabular-nums">{formatPrice(price)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MoneyPanels() {
  const { cost, profit, percent } = EXAMPLE.margin;
  return (
    <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2 xl:col-span-3">
      <section className="flex flex-col justify-between rounded-2xl bg-ticket p-5 text-on-ticket">
        <h4 className="text-sm font-semibold">Sell yours at</h4>
        <p className="display-type mt-6 text-5xl">{formatPrice(EXAMPLE.suggestedPrice)}</p>
        <p className="mt-2 text-sm">Just under the typical {formatPrice(EXAMPLE.typicalPrice)}</p>
      </section>
      <Panel title="Profit margin" className="flex flex-col justify-between">
        <p className="display-type mt-6 text-5xl">{percent}%</p>
        <div>
          <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-go" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {formatPrice(profit)} a sale after {formatPrice(cost)} supplier cost, before fees and ads
          </p>
        </div>
      </Panel>
    </div>
  );
}
