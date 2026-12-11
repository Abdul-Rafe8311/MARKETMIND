import Link from "next/link";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { PlanCards } from "@/components/landing/plan-cards";
import { Section, SectionHeading } from "@/components/landing/section";
import { Showcase } from "@/components/landing/showcase";
import { Button } from "@/components/ui/button";
import { SAMPLES } from "@/lib/samples";

export default function HomePage() {
  return (
    <main>
      <Hero sampleHref={`/sample/${SAMPLES[0].slug}`} />
      <Showcase />
      <Pricing />
      <FinalCta />
    </main>
  );
}

function Pricing() {
  return (
    <Section id="pricing" className="relative -mt-10 rounded-t-[2.5rem] bg-linear-to-b from-panel to-paper sm:-mt-14 sm:rounded-t-[4rem]">
      <SectionHeading title="Cheaper than one bad order" />
      <PlanCards
        actions={{
          free: (
            <Button asChild variant="outline" className="min-h-13 w-full">
              <Link href="/dashboard">Start free</Link>
            </Button>
          ),
          pro: (
            <Button asChild className="min-h-13 w-full">
              <Link href="/pricing">Go Pro</Link>
            </Button>
          ),
          max: (
            <Button asChild variant="outline" className="min-h-13 w-full">
              <Link href="/pricing">Go Max</Link>
            </Button>
          ),
        }}
      />
      <Faq />
    </Section>
  );
}
