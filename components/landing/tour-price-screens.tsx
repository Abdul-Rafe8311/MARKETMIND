"use client";

import * as m from "framer-motion/m";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { VERDICT_FILL } from "@/components/report/verdict-badge";
import type { Sample } from "@/lib/samples";
import { cn, formatPrice } from "@/lib/utils";
import { CountUp } from "./count-up";
import { Heading, RIVAL_PICKS, SCREEN, useStill } from "./tour-parts";

/** How high each rival's tag stands above the line, in rem. Neighbours differ, so tags never cover each other. */
const TAG_LIFTS = [1.25, 3, 4.75];

const AXIS_FROM = 4;
const AXIS_TO = 22;
const percent = (price: number): number => ((price - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100;

export function PriceScreen({ sample }: { sample: Sample }) {
  const still = useStill();
  const { competitors, market } = sample.report.result;
  const rivals = RIVAL_PICKS.map((index) => competitors[index].price).sort((a, b) => a - b);
  const mine = sample.report.insights.strategy.suggestedPrice;
  return (
    <div className={SCREEN}>
      <Heading>Where your price fits</Heading>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-x-2 top-[58%] h-1 rounded-full bg-line" />
        {rivals.map((price, index) => (
          <Marker
            key={price}
            at={percent(price)}
            lift={TAG_LIFTS[index % TAG_LIFTS.length]}
            delay={0.2 + index * 0.2}
            still={still}
            className="bg-shelf text-ink"
          >
            {formatPrice(price)}
          </Marker>
        ))}
        <Marker at={percent(mine)} lift={6.5} delay={1.6} still={still} className="bg-brand text-on-brand" strong>
          Sell yours at {formatPrice(mine)}
        </Marker>
        <div className="absolute top-[58%] flex -translate-x-1/2 flex-col items-center" style={{ left: `${percent(market.medianPrice)}%` }}>
          <span aria-hidden className="h-6 border-l-2 border-dashed border-muted" />
          <span className="mt-1 rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
            Typical price {formatPrice(market.medianPrice)}
          </span>
        </div>
      </div>
    </div>
  );
}

type MarkerProps = { at: number; lift: number; delay: number; still: boolean; strong?: boolean; className: string; children: ReactNode };

/** A price tag that drops onto the line from above. */
function Marker({ at, lift, delay, still, strong = false, className, children }: MarkerProps) {
  return (
    <m.div
      initial={still ? false : { y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: strong ? 260 : 320, damping: strong ? 14 : 20 }}
      className="absolute top-[58%] flex -translate-x-1/2 -translate-y-full flex-col items-center"
      style={{ left: `${Math.min(86, Math.max(14, at))}%` }}
    >
      <span className={cn("rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shadow-card", strong ? "type-display text-xl" : "text-sm", className)}>
        {children}
      </span>
      <span aria-hidden className="border-l-2 border-line" style={{ height: `${lift}rem` }} />
    </m.div>
  );
}

const RING_RADIUS = 50;

export function VerdictScreen({ sample }: { sample: Sample }) {
  const still = useStill();
  const { verdict, score } = sample.report;
  const { margin } = sample.report;
  const { strategy } = sample.report.insights;
  return (
    <div className={SCREEN}>
      <div className="flex items-center gap-5">
        <div className="relative size-28 shrink-0 text-go">
          <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90" fill="none" stroke="currentColor" strokeWidth={14}>
            <circle cx={60} cy={60} r={RING_RADIUS} opacity={0.22} />
            <m.circle
              cx={60}
              cy={60}
              r={RING_RADIUS}
              strokeLinecap="round"
              initial={still ? false : { pathLength: 0 }}
              animate={{ pathLength: score / 100 }}
              transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </svg>
          <p className="type-display absolute inset-0 grid place-items-center text-4xl text-ink">
            <CountUp to={score} durationMs={1400} />
          </p>
        </div>
        <div>
          <m.p
            initial={still ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, type: "spring", stiffness: 380, damping: 16 }}
            className={cn("type-display inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-5xl", VERDICT_FILL[verdict])}
          >
            <Check aria-hidden className="size-8" strokeWidth={3.5} />
            {verdict}
          </m.p>
          <p className="mt-2 text-sm text-muted">Worth selling. Out of 100.</p>
        </div>
      </div>
      {margin && (
        <m.p
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1 }}
          className="rounded-2xl bg-shelf px-4 py-3 text-sm"
        >
          <span className="type-display text-2xl">{margin.percent}%</span> margin: sell at {formatPrice(strategy.suggestedPrice)}, keep{" "}
          {formatPrice(margin.profit)} before ads and shipping.
        </m.p>
      )}
      <ul className="space-y-1.5 text-sm font-semibold">
        {strategy.hooks.map((hook, index) => (
          <m.li
            key={hook}
            initial={still ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.4 + index * 0.2 }}
            className="flex gap-2"
          >
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={3} />
            {hook}
          </m.li>
        ))}
      </ul>
    </div>
  );
}
