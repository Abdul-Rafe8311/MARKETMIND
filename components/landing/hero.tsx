import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Sample } from "@/lib/samples";
import { MarketStats } from "@/components/report/market-stats";
import { VerdictCard } from "@/components/report/verdict-card";
import { HeroBackdrop } from "./hero-backdrop";
import { HeroReport } from "./hero-report";
import { SourceMarquee } from "./source-marquee";

/** Starts behind the floating bar, so the picture reaches the top of the screen. */
export function Hero({ sample }: { sample: Sample }) {
  const { verdict, score, result } = sample.report;
  return (
    <section className="tone-deep relative -mt-18 overflow-hidden px-4 pb-28 sm:px-8 sm:pb-36">
      <HeroBackdrop />
      <div className="relative mx-auto max-w-[1100px]">
        <div className="flex min-h-[min(44rem,86svh)] flex-col pt-28">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <h1 className="type-h1">
              <span className="block animate-enter sm:whitespace-nowrap">Know if it&apos;ll sell</span>
              <span className="block animate-enter sm:whitespace-nowrap [animation-delay:100ms]">before you stock it.</span>
            </h1>
            <p className="type-lead mt-6 max-w-[56ch] animate-enter text-balance [animation-delay:220ms]">
              MarketMind&apos;s AI agents check Amazon, Google Shopping, TikTok and real reviews, then give you a clear GO, RISKY or
              NO-GO in about 60 seconds.
            </p>
            <div className="mt-8 flex w-full animate-enter flex-col gap-3 [animation-delay:340ms] sm:w-auto sm:flex-row sm:gap-4">
              <Button asChild size="lg">
                <Link href="/dashboard">Check a product free</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={`/sample/${sample.slug}`}>See a sample report</Link>
              </Button>
            </div>
          </div>
          <div className="mt-10 animate-enter [animation-delay:460ms]">
            <SourceMarquee />
          </div>
        </div>
        <div className="mt-10 sm:mt-12">
          <HeroReport>
            <p className="type-h3 px-2 pt-1">{sample.name}: should you sell it?</p>
            <VerdictCard verdict={verdict} score={score} reason={result.reason} />
            <MarketStats market={result.market} trend={result.trend} />
          </HeroReport>
        </div>
      </div>
    </section>
  );
}
