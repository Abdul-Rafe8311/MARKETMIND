import type { Competitor } from "@/lib/schemas/report";
import { CompetitorList } from "./competitor-list";
import type { Saving } from "./save-button";
import { Section } from "./section";

export function CompetitorSection({ competitors, saving }: { competitors: Competitor[]; saving?: Saving }) {
  return (
    <Section id="rivals" title="Who you're up against" intro="The competitors with the most reviews.">
      <CompetitorList items={competitors.map((competitor) => ({ competitor, saving }))} />
    </Section>
  );
}
