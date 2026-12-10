import Link from "next/link";
import { ResearchField } from "@/components/research-field";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import type { Sample } from "@/lib/samples";
import { ReportFrame } from "./report-frame";
import { TiltIn } from "./tilt-in";

/** Starts behind the floating bar, so the yellow reaches the top of the screen. */
export function Hero({ sample }: { sample: Sample }) {
  return (
    <section className="-mt-18 overflow-x-clip bg-linear-to-b from-ticket from-35% via-ticket/60 via-75% to-paper px-4 pt-28 pb-14 sm:px-6 sm:pt-36">
      <div className="mx-auto max-w-[1032px]">
        <h1 className="label-type text-[clamp(4rem,14vw,9.25rem)] leading-[0.88] text-balance">Should you sell it?</h1>
        <div className="mt-6 grid gap-x-14 gap-y-6 sm:mt-8 lg:grid-cols-2">
          <p className="max-w-[46ch] text-lg leading-snug sm:text-xl">
            Type a product. In about a minute, AI checks the competition and tells you <strong>GO</strong>,{" "}
            <strong>RISKY</strong> or <strong>NO-GO</strong>.
          </p>
          <div>
            <form action="/dashboard">
              <ResearchField />
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button asChild variant="outline">
                <Link href={`/sample/${sample.slug}`}>Try a sample</Link>
              </Button>
              <span className="text-sm">No sign-up for samples. {PLANS.free.reports} free reports a month.</span>
            </div>
          </div>
        </div>
        <div className="mt-10 sm:mt-14">
          <TiltIn>
            <ReportFrame sample={sample} />
          </TiltIn>
        </div>
      </div>
    </section>
  );
}
