import type { Competitor, Market } from "@/lib/schemas/report";
import { formatCount, formatPrice } from "@/lib/utils";
import { PriceShelf } from "./price-shelf";
import { Section } from "./section";

export function MarketSection({ market, competitors }: { market: Market; competitors: Competitor[] }) {
  return (
    <Section title="The market">
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-3">
        <Figure label="Competing listings" value={formatCount(market.competitorCount)} />
        <Figure label="Price range" value={`${formatPrice(market.minPrice)} to ${formatPrice(market.maxPrice)}`} />
        <Figure
          label="Customer reviews"
          value={formatCount(market.reviewVolume)}
          note="A sign of demand. Stores don't publish sales."
        />
      </dl>
      <div className="mt-8">
        <PriceShelf competitors={competitors} market={market} />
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
