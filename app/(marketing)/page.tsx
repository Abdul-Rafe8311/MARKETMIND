import Link from "next/link";
import { AgentCards } from "@/components/landing/agent-cards";
import { Demo } from "@/components/landing/demo";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PlanCards } from "@/components/landing/plan-cards";
import { SampleReport } from "@/components/landing/sample-report";
import { Section, SectionHeading } from "@/components/landing/section";
import { Sources } from "@/components/landing/sources";
import { Why } from "@/components/landing/why";
import { Button } from "@/components/ui/button";
import { SAMPLES } from "@/lib/samples";

const SAMPLE_HREF = `/sample/${SAMPLES[0].slug}`;

export default function HomePage() {
  return (
    <main>
      <Hero sampleHref={SAMPLE_HREF} />
      <section aria-label="Demonstration" className="px-4 pt-10 pb-20 sm:px-8 sm:pb-28">
        <div className="mx-auto max-w-[1240px]">
          <Demo />
        </div>
      </section>
      <Sources />
      <HowItWorks />
      <AgentCards />
      <SampleReport sampleHref={SAMPLE_HREF} />
      <Why />
      <Pricing />
      <FinalCta />
    </main>
  );
}

function Pricing() {
  return (
    <Section id="pricing" className="bg-linear-to-b from-paper via-panel to-paper">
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
