import { Card } from "@/components/ui/card";
import { Section, SectionHeader } from "@/components/ui/section";
import type { Competitor, Market, Trend } from "@/lib/schemas/report";
import { MarketStats } from "./market-stats";
import { PriceShelf } from "./price-shelf";

type MarketSectionProps = {
  market: Market;
  competitors: Competitor[];
  trend: Trend | null;
  suggestedPrice?: number;
};

export function MarketSection({ market, competitors, trend, suggestedPrice }: MarketSectionProps) {
  return (
    <Section id="market">
      <SectionHeader title="The market" intro="How crowded it is, what people pay and how many buy." />
      <MarketStats market={market} trend={trend} />
      <Card className="mt-4">
        <PriceShelf competitors={competitors} market={market} suggestedPrice={suggestedPrice} />
      </Card>
    </Section>
  );
}
