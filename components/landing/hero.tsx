import Link from "next/link";
import { ProductDither } from "@/components/login/product-dither";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { AGENT_IDS } from "./agents";
import { HeroFindings } from "./hero-findings";
import { ProductSearch } from "./product-search";
import { SourceMark } from "./source-mark";

/** Starts behind the floating bar, so the picture reaches the top of the screen. */
export function Hero({ sampleHref }: { sampleHref: string }) {
  return (
    <section className="relative -mt-18 overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] size-[60rem] max-w-full animate-drift rounded-full bg-ticket/20 blur-[140px]" />
      <div className="relative mx-auto max-w-[1440px] lg:min-h-[min(58rem,100svh)]">
        <div className="relative z-10 mx-auto flex max-w-[1304px] flex-col px-4 pt-32 sm:px-8 lg:min-h-[min(58rem,100svh)] lg:justify-center lg:pt-28 lg:pb-16">
          <h1 className="display-type -ml-[0.04em] text-[clamp(2.7rem,12.4vw,5.5rem)] lg:text-[clamp(5rem,8vw,8rem)]">
            <HeadlineLine>Know Before</HeadlineLine>{" "}
            <HeadlineLine className="[animation-delay:110ms]">You Stock.</HeadlineLine>
          </h1>
          <div className="animate-rise [animation-delay:300ms]">
            <p className="mt-6 max-w-[50ch] text-lg leading-relaxed text-ink/85 lg:mt-8 lg:text-xl">
              Stop guessing which products will sell. Let four AI research agents analyze the market, competitors, trends
              and customer complaints before you invest.
            </p>
            <ProductSearch className="mt-8 max-w-[43rem] lg:mt-10" />
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild variant="outline" className="border border-ink/30 bg-paper/50 backdrop-blur hover:border-ink hover:bg-ink/10">
                <Link href={sampleHref}>Explore Sample Report</Link>
              </Button>
              <p className="flex items-center gap-3 text-sm text-ink/80">
                <span aria-hidden className="flex gap-2.5 text-glow">
                  {AGENT_IDS.map((id) => (
                    <SourceMark key={id} id={id} className="size-4.5" />
                  ))}
                </span>
                Four agents, {PLANS.free.reports} free reports a month
              </p>
            </div>
          </div>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}

function HeadlineLine({ className, children }: { className?: string; children: string }) {
  return (
    <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em] whitespace-nowrap">
      <span className={cn("block animate-lift", className)}>{children}</span>
    </span>
  );
}

/** The product under the scanner. Beside the headline on a wide screen, under the search box on a narrow one. */
function HeroArt() {
  return (
    <div className="relative mx-auto mt-4 h-[26rem] max-w-2xl sm:h-[38rem] lg:absolute lg:max-w-none lg:inset-y-0 lg:right-0 lg:left-[48%] lg:mt-0 lg:h-auto">
      <ProductDither className="absolute inset-0 mask-[radial-gradient(ellipse_50%_56%_at_50%_48%,black_45%,transparent)] [--panel:var(--paper)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-[12%] inset-y-0 animate-sweep mask-[linear-gradient(to_right,transparent,black_30%,black_70%,transparent)]">
        <span className="absolute inset-x-0 top-1/2 h-px bg-linear-to-r from-transparent via-glow to-transparent" />
        <span className="absolute inset-x-0 top-1/2 h-24 -translate-y-full bg-linear-to-t from-ticket/30 to-transparent" />
      </div>
      <HeroFindings />
    </div>
  );
}
