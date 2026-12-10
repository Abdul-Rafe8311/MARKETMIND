import Link from "next/link";
import { ResearchField } from "@/components/research-field";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import type { Sample } from "@/lib/samples";
import { CheckSentence } from "./check-sentence";
import { ReportFrame } from "./report-frame";
import { Reveal } from "./reveal";
import { TiltIn } from "./tilt-in";

/** Starts behind the floating bar, so the yellow reaches the top of the screen. */
export function Hero({ sample }: { sample: Sample }) {
  return (
    <section className="-mt-18 overflow-x-clip bg-linear-to-b from-hero from-35% via-hero/60 via-75% to-paper px-4 pt-28 pb-14 sm:px-6 sm:pt-36">
      <div className="mx-auto max-w-[1032px]">
        <HeroIntro sampleSlug={sample.slug} />
        <Reveal className="@container mt-12 max-w-[56rem] sm:mt-16">
          <CheckSentence />
        </Reveal>
        <div className="mt-12 sm:mt-16">
          <TiltIn>
            <ReportFrame sample={sample} />
          </TiltIn>
        </div>
      </div>
    </section>
  );
}

/** Sized by its container, so it also fits a column. */
export function HeroIntro({ sampleSlug }: { sampleSlug: string }) {
  return (
    <div className="@container">
      <h1 className="label-type text-[clamp(4rem,14cqw,9.25rem)] leading-[0.88] text-balance">Should you sell it?</h1>
      <div className="mt-6 grid gap-x-14 gap-y-6 @2xl:mt-8 @5xl:grid-cols-2">
        <p className="max-w-[46ch] text-lg leading-snug @2xl:text-xl">
          Type a product. In about a minute, AI checks the competition and tells you <strong>GO</strong>,{" "}
          <strong>RISKY</strong> or <strong>NO-GO</strong>.
        </p>
        <div>
          <form action="/dashboard">
            <ResearchField />
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button asChild variant="outline">
              <Link href={`/sample/${sampleSlug}`}>Try a sample</Link>
            </Button>
            <span className="text-sm">No sign-up for samples. {PLANS.free.reports} free reports a month.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
