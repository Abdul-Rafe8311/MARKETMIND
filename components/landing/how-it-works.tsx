"use client";

import * as m from "framer-motion/m";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { VerdictTag } from "@/components/report/verdict-badge";
import { EXAMPLE } from "@/lib/example-report";
import { cn } from "@/lib/utils";
import { AGENT_IDS } from "./agents";
import { Section, SectionHeading } from "./section";
import { SourceMark } from "./source-mark";

export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionHeading title="From idea to answer in about a minute" />
      {/* Each step sticks, so the next one slides over it. */}
      <ol className="space-y-5">
        <Step number="01" title="Enter a product" text="A name is enough. A link to a listing works too." className="bg-shelf" art={<TypedSearch />} />
        <Step
          number="02"
          title="Four AI agents research the market"
          text="They search stores, compare rivals, check TikTok and read reviews."
          className="bg-hero lg:top-32"
          art={<Converging />}
        />
        <Step
          number="03"
          title="Receive your verdict"
          text="GO, RISKY or NO-GO, with a score and the reasons behind it."
          className="border-transparent bg-ticket text-on-ticket lg:top-40"
          textClassName="text-on-ticket/90"
          art={<Verdicts />}
        />
      </ol>
    </Section>
  );
}

type StepProps = { number: string; title: string; text: string; className: string; textClassName?: string; art: ReactNode };

function Step({ number, title, text, className, textClassName = "text-muted", art }: StepProps) {
  return (
    <li className={cn("grid gap-8 overflow-hidden rounded-3xl border border-edge p-6 sm:p-12 lg:sticky lg:top-24 lg:min-h-[25rem] lg:grid-cols-2 lg:items-center", className)}>
      <div>
        <p className="display-type text-2xl sm:text-3xl">{number}</p>
        <h3 className="display-type mt-6 max-w-[14ch] text-4xl sm:text-5xl lg:mt-14">{title}</h3>
        <p className={cn("mt-4 max-w-[38ch] text-lg", textClassName)}>{text}</p>
      </div>
      <div aria-hidden>{art}</div>
    </li>
  );
}

function TypedSearch() {
  return (
    // The box watches for the scroll: a fully clipped word never counts as seen.
    <m.div
      initial="empty"
      whileInView="typed"
      viewport={{ once: true, amount: 0.8 }}
      className="relative rounded-2xl bg-ink p-5 text-paper shadow-[0_0_90px] shadow-ticket/40 sm:p-7"
    >
      <div className="flex items-center gap-4">
        <Search className="size-7 shrink-0 text-ticket" strokeWidth={2.5} />
        <span className="overflow-hidden text-xl font-medium whitespace-nowrap sm:text-3xl">
          <m.span
            className="inline-block"
            variants={{ empty: { clipPath: "inset(0 100% 0 0)" }, typed: { clipPath: "inset(0 0% 0 0)" } }}
            transition={{ duration: 1.4, delay: 0.3, ease: "linear" }}
          >
            {EXAMPLE.product.toLowerCase()}
          </m.span>
        </span>
        <span className="h-8 w-0.5 animate-pulse bg-ticket" />
      </div>
    </m.div>
  );
}

const LINE_ENDS = [40, 120, 200, 280];

function Converging() {
  return (
    <div className="relative mx-auto aspect-[480/320] w-full max-w-lg">
      <svg viewBox="0 0 480 320" fill="none" className="absolute inset-0 size-full" strokeWidth={2.5}>
        {LINE_ENDS.map((y, index) => (
          <g key={y}>
            <path d={`M60 ${y} C230 ${y} 220 160 380 160`} className="stroke-edge" />
            <m.path
              d={`M60 ${y} C230 ${y} 220 160 380 160`}
              className="stroke-glow"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.3, delay: 0.2 + index * 0.18, ease: "easeInOut" }}
            />
          </g>
        ))}
      </svg>
      {AGENT_IDS.map((id, index) => (
        <span
          key={id}
          className="absolute left-[12.5%] grid aspect-square w-[13%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-edge bg-paper"
          style={{ top: `${(LINE_ENDS[index] / 320) * 100}%` }}
        >
          <SourceMark id={id} className="size-[48%]" />
        </span>
      ))}
      <span className="absolute top-1/2 left-[82%] grid aspect-square w-[25%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl bg-ticket text-5xl shadow-[0_0_80px] shadow-ticket/80 sm:text-6xl">
        <span className="label-type">M</span>
      </span>
    </div>
  );
}

function Verdicts() {
  return (
    <div className="flex flex-col items-start gap-4 lg:items-end">
      {(["NO-GO", "RISKY", "GO"] as const).map((verdict, index) => (
        <m.div
          key={verdict}
          data-motion
          initial={{ opacity: 0, x: 80 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.15 * index }}
        >
          <VerdictTag
            verdict={verdict}
            className={cn("py-3 pr-9 pl-5", verdict === EXAMPLE.verdict ? "text-7xl sm:text-8xl" : "text-4xl sm:text-5xl")}
          />
        </m.div>
      ))}
    </div>
  );
}
