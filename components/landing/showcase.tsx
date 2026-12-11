import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Section, type Tone } from "@/components/ui/section";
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
        tone="white"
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
        tone="brand"
      >
        <FloatingDevice turn={14}>
          <VoicePhone sample={FIRST} />
        </FloatingDevice>
      </Band>
      <Band
        title="Know your competition before they beat you."
        text="See who already sells it, what they charge and how buyers rate them. Then launch at a price that gives people a reason to pick you."
        action={{ href: `/sample/${FIRST.slug}#rivals`, label: "Compare the rivals" }}
        tone="blush"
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
        tone="brand"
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
  tone: Tone;
  children: ReactNode;
};

function Band({ id, title, text, action, flipped = false, tone, children }: BandProps) {
  return (
    <Section id={id} tone={tone} className="overflow-hidden">
      <div className="grid grid-cols-1 items-center gap-x-20 gap-y-14 lg:min-h-[36rem] lg:grid-cols-2">
        <div className={cn(flipped && "lg:order-2")}>
          <h2 className="type-h2 max-w-[16ch]">{title}</h2>
          <p className="type-lead mt-5 max-w-[46ch] text-muted">{text}</p>
          <Button asChild size="lg" className="mt-8">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </Section>
  );
}
