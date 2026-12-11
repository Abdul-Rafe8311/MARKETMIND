import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";

export function FinalCta() {
  return (
    <Section tone="brand">
      <SectionHeader
        title="Your next winning product starts with better research."
        intro="Stop guessing. Start researching. Make smarter product decisions with MarketMind."
      />
      <Button asChild size="lg">
        <Link href="/dashboard">Analyze your first product</Link>
      </Button>
    </Section>
  );
}
