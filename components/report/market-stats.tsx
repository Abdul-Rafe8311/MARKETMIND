"use client";

import { StatTile } from "@/components/ui/stat-tile";
import { describeBuzz, describeCompetition, describeDemand, describePrices } from "@/lib/plain-language";
import type { Market, Trend } from "@/lib/schemas/report";
import { formatCompact, formatCount } from "@/lib/utils";
import { useCurrency } from "./currency-context";
import { CurrencyNote } from "./currency-switch";

/** The market in numbers, each with what it means. */
export function MarketStats({ market, trend }: { market: Market; trend: Trend | null }) {
  const { format } = useCurrency().money;
  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        <StatTile label="Listings found" value={formatCount(market.competitorCount)} note={describeCompetition(market)} />
        <StatTile
          label="Price range"
          value={`${format(market.minPrice)} to ${format(market.maxPrice)}`}
          note={describePrices(market, format)}
        />
        <StatTile label="Customer reviews" value={formatCompact(market.reviewVolume)} note={describeDemand(market)} />
        {trend && <StatTile label="TikTok views" value={formatCompact(trend.views)} note={describeBuzz(trend)} />}
      </dl>
      <div className="mt-3">
        <CurrencyNote />
      </div>
    </>
  );
}
