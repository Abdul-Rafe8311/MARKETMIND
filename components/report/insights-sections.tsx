import { ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Section, SectionHeader } from "@/components/ui/section";
import type { Insights, Margin, Strategy, Theme } from "@/lib/schemas/report";
import { cn } from "@/lib/utils";
import { Price } from "./currency-context";
import { HookList } from "./hook-list";

export function InsightsSections({ insights, margin }: { insights: Insights; margin: Margin | null }) {
  const { complaints, praises, strategy } = insights;
  return (
    <>
      <Section id="customers" tone="blush">
        <SectionHeader title="What customers say" intro="From public reviews. Fix what they complain about and keep what they love." />
        <div className="grid gap-x-6 gap-y-14 lg:grid-cols-2">
          <ThemeList title="Complaints" Icon={ThumbsDown} colour="bg-nogo/10 text-nogo" themes={complaints} />
          <ThemeList title="Praise" Icon={ThumbsUp} colour="bg-go/12 text-go" themes={praises} />
        </div>
      </Section>
      <StrategySection strategy={strategy} margin={margin} />
    </>
  );
}

type ThemeListProps = { title: string; Icon: LucideIcon; colour: string; themes: Theme[] };

function ThemeList({ title, Icon, colour, themes }: ThemeListProps) {
  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <h3 className="type-h3">{title}</h3>
        <Badge>{themes.length}</Badge>
      </div>
      {themes.length === 0 && <p className="text-muted">Not enough public reviews to summarise.</p>}
      <ul className="space-y-4">
        {themes.map((theme) => (
          <Card as="li" key={theme.theme} className="flex gap-4 sm:gap-5">
            <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-full", colour)}>
              <Icon className="size-5" />
            </span>
            <ThemeText theme={theme} />
          </Card>
        ))}
      </ul>
    </div>
  );
}

function ThemeText({ theme: { theme, detail, quote, sourceUrl } }: { theme: Theme }) {
  return (
    <div className="max-w-[46ch] min-w-0 pt-2">
      <p className="text-lg leading-snug font-semibold first-letter:uppercase">{theme}</p>
      <p className="mt-2 leading-relaxed">{detail}</p>
      {quote && (
        <blockquote className="mt-4 rounded-2xl bg-shelf p-4 text-sm leading-relaxed text-muted">
          “{quote}”{" "}
          {sourceUrl && (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand underline underline-offset-4">
              Source
            </a>
          )}
        </blockquote>
      )}
    </div>
  );
}

function StrategySection({ strategy, margin }: { strategy: Strategy; margin: Margin | null }) {
  return (
    <Section id="strategy" tone="brand">
      <SectionHeader title="How to win" intro="The price to launch at, what to say, and the ads to say it with." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Card>
          <p className="text-sm font-semibold text-muted">Sell it for</p>
          <p className="type-display mt-3 text-7xl text-brand"><Price value={strategy.suggestedPrice} /></p>
          <p className="mt-5 max-w-[46ch] leading-relaxed">{strategy.priceRationale}</p>
          {margin && <MarginEstimate margin={margin} />}
        </Card>
        <Card title="Your angle">
          <p className="type-lead mt-4 max-w-[56ch]">{strategy.angle}</p>
          <h3 className="type-h3 mt-9 mb-4">Hooks for your ads</h3>
          <HookList hooks={strategy.hooks} />
        </Card>
      </div>
    </Section>
  );
}

function MarginEstimate({ margin }: { margin: Margin }) {
  return (
    <dl className="mt-6 border-t border-line pt-5">
      <dt className="text-sm text-muted">Typical AliExpress cost</dt>
      <dd className="font-semibold"><Price value={margin.supplierCost} /></dd>
      <dt className="mt-4 text-sm text-muted">Estimated profit per sale</dt>
      <dd className="type-display mt-1 text-4xl">
        <Price value={margin.profit} /> ({margin.percent}%)
      </dd>
      <dd aria-hidden className="mt-3 flex h-2 overflow-hidden rounded-full bg-line">
        <span className="animate-grow origin-left rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, margin.percent))}%` }} />
      </dd>
      <dd className="mt-2 text-sm text-muted">Before shipping, ads and fees.</dd>
    </dl>
  );
}
