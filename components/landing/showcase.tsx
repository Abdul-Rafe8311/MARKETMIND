import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SAMPLES } from "@/lib/samples";
import { GO_SCORE, RISKY_SCORE } from "@/lib/verdict";
import { cn } from "@/lib/utils";
import { PriceTag, ReportLaptop, RivalSheet, VerdictPhone, VerdictSheet, VoicePhone } from "./device-screens";
import { FloatingDevice } from "./floating-device";

const [FIRST, , THIRD] = SAMPLES;

/** What the product does, one device at a time. Each band slides up over the last. */
export function Showcase() {
  const { report } = FIRST;
  return (
    <div id="how-it-works" className="scroll-mt-24">
      <Band
        title="Research smarter. Not harder."
        text="Type a product name or paste a link. In about a minute you get the demand, the rivals, the prices and a straight answer, on one page."
        action={{ href: "/dashboard", label: "Research a product" }}
        className="bg-ink text-paper"
        buttonClassName="bg-ticket text-on-ticket hover:bg-hero"
      >
        <FloatingDevice turn={-12}>
          <ReportLaptop sample={FIRST} />
        </FloatingDevice>
      </Band>
      <Band
        flipped
        title="Know what customers really think."
        text="We read Reddit and public reviews, then sort them into what people love and what drives them mad. Fix what drives them mad and you have a better product."
        action={{ href: `/sample/${FIRST.slug}#customers`, label: "Read what they said" }}
        className="bg-linear-to-b from-ticket to-hero"
        buttonClassName="bg-ink text-paper hover:bg-ink/85"
      >
        <FloatingDevice turn={14}>
          <VoicePhone sample={FIRST} />
        </FloatingDevice>
      </Band>
      <Band
        title="Know your competition before they beat you."
        text="See who already sells it, what they charge and how buyers rate them. Then launch at a price that gives people a reason to pick you."
        action={{ href: `/sample/${FIRST.slug}#rivals`, label: "Compare the rivals" }}
        className="bg-linear-to-br from-panel to-hero"
        buttonClassName="bg-ticket text-on-ticket hover:bg-ink hover:text-paper"
      >
        <div className="relative pb-14">
          <FloatingDevice turn={-10}>
            <RivalSheet sample={FIRST} />
          </FloatingDevice>
          <FloatingDevice turn={-16} travel={130} className="absolute right-0 bottom-0 sm:-right-6">
            <PriceTag price={report.insights.strategy.suggestedPrice} typical={report.result.market.medianPrice} />
          </FloatingDevice>
        </div>
      </Band>
      <Band
        flipped
        id="sample-report"
        title="Make your next product decision with confidence."
        text="Every report ends in one word: GO, RISKY or NO-GO. You also get a score out of 100 and the reason behind it."
        action={{ href: `/sample/${FIRST.slug}`, label: "Open a real report" }}
        className="bg-black"
        buttonClassName="bg-ticket text-on-ticket hover:bg-ink hover:text-paper"
      >
        <div className="relative mx-auto max-w-lg py-10">
          <FloatingDevice turn={12}>
            <VerdictPhone verdict={report.verdict} score={report.score} name={FIRST.name} reason={report.result.reason} />
          </FloatingDevice>
          <FloatingDevice turn={20} travel={120} className="absolute top-[8%] left-0 hidden w-44 sm:block">
            <VerdictSheet verdict={THIRD.report.verdict} title={THIRD.name} text={`Scored ${THIRD.report.score}. ${RISKY_SCORE} to ${GO_SCORE - 1} is RISKY.`} />
          </FloatingDevice>
          <FloatingDevice turn={-20} travel={150} className="absolute right-0 bottom-[12%] hidden w-44 sm:block">
            <VerdictSheet verdict="NO-GO" title="Skip it" text={`Anything under ${RISKY_SCORE}.`} />
          </FloatingDevice>
        </div>
      </Band>
    </div>
  );
}

type BandProps = {
  id?: string;
  title: string;
  text: string;
  action: { href: string; label: string };
  /** Puts the device on the left. */
  flipped?: boolean;
  className: string;
  buttonClassName: string;
  children: ReactNode;
};

function Band({ id, title, text, action, flipped = false, className, buttonClassName, children }: BandProps) {
  return (
    <section id={id} className={cn("relative -mt-10 scroll-mt-16 overflow-hidden rounded-t-[2.5rem] px-4 pt-20 pb-32 sm:-mt-14 sm:rounded-t-[4rem] sm:px-8 lg:py-28 lg:pb-40", className)}>
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-x-20 gap-y-14 lg:min-h-[40rem] lg:grid-cols-2">
        <div className={cn(flipped && "lg:order-2")}>
          <h2 className="label-type max-w-[14ch] text-[clamp(2.75rem,5.8vw,5.25rem)] leading-[0.94] text-balance uppercase">{title}</h2>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed opacity-85 sm:text-xl">{text}</p>
          <Button asChild className={cn("mt-8 min-h-13 rounded-full px-8", buttonClassName)}>
            <Link href={action.href}>{action.label}</Link>
          </Button>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
