import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "./hero-backdrop";
import { HeroReport } from "./hero-report";
import { SourceMarquee } from "./source-marquee";

/** Starts behind the floating bar, so the picture reaches the top of the screen. */
export function Hero({ sampleHref }: { sampleHref: string }) {
  return (
    <section className="relative -mt-18 overflow-hidden px-4 pb-24 sm:px-8 sm:pb-36">
      <HeroBackdrop />
      <div className="relative mx-auto max-w-[1100px]">
        <div className="flex min-h-[min(44rem,86svh)] flex-col pt-28">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <h1 className="display-type text-[clamp(2rem,9.5vw,6.5rem)] lg:text-[clamp(5rem,7.4vw,6.75rem)]">
              <span className="block animate-enter whitespace-nowrap">Know if it&apos;ll sell</span>
              <span className="block animate-enter whitespace-nowrap [animation-delay:100ms]">before you stock it.</span>
            </h1>
            <p className="mt-6 max-w-[56ch] animate-enter text-lg text-balance leading-relaxed text-ink/90 [animation-delay:220ms] sm:text-xl">
              MarketMind&apos;s AI agents check Amazon, Google Shopping, TikTok and real reviews, then give you a clear GO, RISKY or
              NO-GO in about 60 seconds.
            </p>
            <div className="mt-8 flex w-full animate-enter flex-col gap-3 [animation-delay:340ms] sm:w-auto sm:flex-row sm:gap-4">
              <Cta href="/login" className="bg-ticket text-on-ticket hover:bg-ticket/85">
                Check a product free
              </Cta>
              <Cta href={sampleHref} className="bg-ink text-paper hover:bg-ink/85">
                See a sample report
              </Cta>
            </div>
          </div>
          <div className="mt-10 animate-enter [animation-delay:460ms]">
            <SourceMarquee />
          </div>
        </div>
        <div className="mt-10 sm:mt-12">
          <HeroReport />
        </div>
      </div>
    </section>
  );
}

function Cta({ href, className, children }: { href: string; className: string; children: string }) {
  return (
    <Button asChild className={cn("min-h-14 rounded-full px-8 text-lg", className)}>
      <Link href={href}>{children}</Link>
    </Button>
  );
}
