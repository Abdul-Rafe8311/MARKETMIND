import Link from "next/link";
import { Faq } from "@/components/landing/faq";
import { DemoSection } from "@/components/landing/demo-section";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { PlanCards } from "@/components/landing/plan-cards";
import { Showcase } from "@/components/landing/showcase";
import { Button } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";
import { SAMPLES } from "@/lib/samples";

export default function HomePage() {
  return (
    <main>
      <Hero sample={SAMPLES[0]} />
      <DemoSection />
      <Showcase />
      <Pricing />
      <FinalCta />
    </main>
  );
}

function Pricing() {
  return (
    <Section id="pricing">
      <SectionHeader title="Cheaper than one bad order" />
      <PlanCards
        actions={{
          free: (
            <Button asChild variant="outline" className="w-full">
              <Link href="/dashboard">Start free</Link>
            </Button>
          ),
          pro: (
            <Button asChild className="w-full">
              <Link href="/pricing">Go Pro</Link>
            </Button>
          ),
          max: (
            <Button asChild variant="outline" className="w-full">
              <Link href="/pricing">Go Max</Link>
            </Button>
          ),
        }}
      />
      <div className="mt-24 sm:mt-32">
        <Faq />
      </div>
    </Section>
  );
}
