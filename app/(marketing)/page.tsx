import Link from "next/link";
import { Faq } from "@/components/landing/faq";
import { Hero } from "@/components/landing/hero";
import { Marquee } from "@/components/landing/marquee";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { Reveal } from "@/components/landing/reveal";
import { ScanDemo } from "@/components/landing/scan-demo";
import { StatsBar } from "@/components/landing/stats-bar";
import { Trending } from "@/components/landing/trending";
import { Button } from "@/components/ui/button";
import { SAMPLES } from "@/lib/samples";

const [HERO_SAMPLE] = SAMPLES;

export default function HomePage() {
  return (
    <main>
      <Hero sample={HERO_SAMPLE} />
      <StatsBar />
      <HowItWorks />
      <Trending />
      <Marquee />
      <Pricing />
    </main>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-10 bg-panel px-4 py-20 text-on-panel sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1032px]">
        <Reveal>
          <h2 className="label-type text-5xl text-balance sm:text-7xl">Four agents, one answer</h2>
          <p className="mt-3 mb-10 max-w-[55ch] text-lg text-on-panel/75">Watch a minute of research in five seconds.</p>
        </Reveal>
        <ScanDemo />
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section className="overflow-x-clip px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1032px]">
        <Reveal className="relative z-10">
          <h2 className="label-type mb-10 max-w-[16ch] text-5xl text-balance sm:text-7xl">Cheaper than one bad ad test</h2>
        </Reveal>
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
              <Button asChild variant="ticket" className="w-full">
                <Link href="/pricing">Go Max</Link>
              </Button>
            ),
          }}
        />
        <PlanComparison />
        <Faq />
      </div>
    </section>
  );
}
