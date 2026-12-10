import { describeBuzz, describeCompetition, describeDemand, describePrices } from "@/lib/plain-language";
import type { Competitor, Market, Trend } from "@/lib/schemas/report";
import { formatCompact, formatCount, formatPrice } from "@/lib/utils";
import { PriceShelf } from "./price-shelf";
import { Section } from "./section";

type MarketSectionProps = {
  market: Market;
  competitors: Competitor[];
  trend: Trend | null;
  suggestedPrice?: number;
};

export function MarketSection({ market, competitors, trend, suggestedPrice }: MarketSectionProps) {
  return (
    <Section id="market" title="The market">
      <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          label="Who else sells it?"
          value={`${formatCount(market.competitorCount)} listings`}
          meaning={describeCompetition(market)}
        />
        <Figure
          label="What do they charge?"
          value={`${formatPrice(market.minPrice)} to ${formatPrice(market.maxPrice)}`}
          meaning={describePrices(market)}
        />
        <Figure
          label="Do people want it?"
          value={`${formatCompact(market.reviewVolume)} reviews`}
          meaning={describeDemand(market)}
        />
        {trend && (
          <Figure label="Is TikTok into it?" value={`${formatCompact(trend.views)} views`} meaning={describeBuzz(trend)} />
        )}
      </dl>
      <div className="mt-8">
        <PriceShelf competitors={competitors} market={market} suggestedPrice={suggestedPrice} />
      </div>
    </Section>
  );
}

function Figure({ label, value, meaning }: { label: string; value: string; meaning: string }) {
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="label-type mt-1 text-3xl">{value}</dd>
      <dd className="mt-1 text-muted">{meaning}</dd>
    </div>
  );
}
