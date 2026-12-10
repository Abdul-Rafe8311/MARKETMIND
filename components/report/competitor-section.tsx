import { CompareBars, type Metric } from "@/components/compare-bars";
import type { Competitor } from "@/lib/schemas/report";
import { CompetitorList } from "./competitor-list";
import type { Saving } from "./save-button";
import { Section } from "./section";

type CompetitorSectionProps = {
  competitors: Competitor[];
  saving?: Saving;
  /** Part of the paid strategy. Never pass it for someone who can't see that. */
  suggestedPrice?: number;
};

export function CompetitorSection({ competitors, saving, suggestedPrice }: CompetitorSectionProps) {
  return (
    <Section id="rivals" title="Who you're up against" intro="The competitors with the most reviews.">
      <CompareBars
        metrics={comparisons(suggestedPrice)}
        items={competitors.map(({ name, price, reviewCount }) => ({ name, values: { price, reviews: reviewCount } }))}
      />
      <div className="mt-4">
        <CompetitorList items={competitors.map((competitor) => ({ competitor, saving }))} />
      </div>
    </Section>
  );
}

function comparisons(suggestedPrice: number | undefined): Metric[] {
  return [
    { key: "price", label: "Price", kind: "price", marker: suggestedPrice ? { label: "Yours", value: suggestedPrice } : undefined },
    { key: "reviews", label: "Reviews", kind: "count" },
  ];
}
