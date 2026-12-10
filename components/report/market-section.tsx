import type { Competitor, Market, Trend } from "@/lib/schemas/report";
import { formatCompact, formatCount, formatPrice, pluralise } from "@/lib/utils";
import { PriceShelf } from "./price-shelf";
import { Section } from "./section";

type MarketSectionProps = { market: Market; competitors: Competitor[]; trend: Trend | null; suggestedPrice?: number };

export function MarketSection({ market, competitors, trend, suggestedPrice }: MarketSectionProps) {
  return (
    <Section title="The market">
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        <Figure label="Competing listings" value={formatCount(market.competitorCount)} />
        <Figure label="Price range" value={`${formatPrice(market.minPrice)} to ${formatPrice(market.maxPrice)}`} />
        <Figure
          label="Customer reviews"
          value={formatCount(market.reviewVolume)}
          note="A sign of demand. Stores don't publish sales."
        />
        {trend && (
          <Figure
            label="TikTok views"
            value={formatCompact(trend.views)}
            note={`Across the top ${pluralise(trend.videoCount, "video")}, ${trend.recentCount} from the last 90 days.`}
          />
        )}
      </dl>
      <div className="mt-8">
        <PriceShelf competitors={competitors} market={market} suggestedPrice={suggestedPrice} />
      </div>
    </Section>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="label-type mt-1 text-3xl">{value}</dd>
      {note && <dd className="mt-1 text-sm text-muted">{note}</dd>}
    </div>
  );
}
