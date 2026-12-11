"use client";

import { useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Search } from "lucide-react";
import type { ReactNode } from "react";
import type { Sample } from "@/lib/samples";
import { cn, formatCompact, formatPrice } from "@/lib/utils";
import { CountUp } from "./count-up";
import { SourceMark } from "./source-mark";
import { SOURCES, Typed } from "./tour-screens";

// What's on this screen comes from a real sample report.

/** How long each screen stays, in milliseconds. Together about twelve seconds. */
export const PHASE_MS = [3200, 2200, 2200, 2200, 2400];
export const LAST_PHASE = PHASE_MS.length - 1;

const RIVALS = 3;
const COMPLAINTS = 3;
const RING_RADIUS = 50;
/** The shape of the line is for show. The report only keeps the total views. */
const TREND_PATH = "M2 34 C14 32 20 30 30 26 S46 28 58 20 S78 14 90 8 S106 4 118 2";

const SCREEN = "flex h-full flex-col gap-2.5";

/** One screen of the app at a time. The screens fade into each other. */
export function AppDemo({ sample, phase }: { sample: Sample; phase: number }) {
  const Screen = SCREENS[phase];
  return (
    <m.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="h-full">
      <Screen sample={sample} />
    </m.div>
  );
}

type StepProps = { sample: Sample };

const SCREENS = [SearchStep, ReportStep, MarketStep, VoiceStep, SellStep];

function useStill(): boolean {
  return useReducedMotion() === true;
}

function Heading({ children }: { children: ReactNode }) {
  return <p className="type-display text-base leading-tight">{children}</p>;
}

function SearchStep({ sample }: StepProps) {
  const still = useStill();
  return (
    <div className={SCREEN}>
      <Heading>What are you selling?</Heading>
      <div className="flex items-center gap-2 rounded-xl border-2 border-line p-1.5 pl-2.5">
        <Search aria-hidden className="size-4 shrink-0 text-muted" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">
          <Typed text={sample.name.toLowerCase()} still={still} />
          {!still && <span aria-hidden className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-blink bg-ink" />}
        </p>
        <span className="rounded-full bg-brand px-2.5 py-1.5 text-xs font-semibold text-on-brand">Research</span>
      </div>
      <ul className="space-y-1.5">
        {SOURCES.map(({ name, mark }, index) => (
          <m.li
            key={name}
            initial={still ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + index * 0.45, duration: 0.3 }}
            className="flex items-center gap-2 rounded-xl bg-shelf px-2.5 py-2"
          >
            <SourceMark id={mark} className="size-4 text-brand" />
            <span className="flex-1 text-sm font-semibold">{name}</span>
            <m.span
              initial={still ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 1.25 + index * 0.45,
                type: "spring",
                stiffness: 500,
                damping: 18,
              }}
              className="grid size-5 place-items-center rounded-full bg-brand text-on-brand"
            >
              <Check aria-hidden className="size-3" strokeWidth={3.5} />
            </m.span>
          </m.li>
        ))}
      </ul>
    </div>
  );
}

function ReportStep({ sample }: StepProps) {
  const still = useStill();
  const { score } = sample.report;
  const { reason } = sample.report.result;
  return (
    <div className={SCREEN}>
      <p className="text-xs font-semibold text-muted">Report for {sample.name.toLowerCase()}</p>
      <div className="flex items-center justify-between gap-2">
        <div className="relative size-16 shrink-0 text-go sm:size-[5.5rem]">
          <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90" fill="none" stroke="currentColor" strokeWidth={14}>
            <circle cx={60} cy={60} r={RING_RADIUS} opacity={0.22} />
            <m.circle
              cx={60}
              cy={60}
              r={RING_RADIUS}
              strokeLinecap="round"
              initial={still ? false : { pathLength: 0 }}
              animate={{ pathLength: score / 100 }}
              transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </svg>
          <p className="type-display absolute inset-0 grid place-items-center text-2xl text-ink sm:text-3xl">
            <CountUp to={score} durationMs={1200} />
          </p>
        </div>
        <m.p
          initial={still ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            delay: 0.35,
            type: "spring",
            stiffness: 380,
            damping: 16,
          }}
          className="type-display inline-flex items-center gap-1.5 rounded-lg bg-go-fill px-2.5 py-1 text-3xl text-on-go sm:px-3 sm:text-4xl"
        >
          <Check aria-hidden className="size-5 sm:size-6" strokeWidth={3.5} />
          GO
        </m.p>
      </div>
      <m.p
        initial={still ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="line-clamp-6 text-sm leading-snug font-medium"
      >
        {reason}
      </m.p>
    </div>
  );
}

function MarketStep({ sample }: StepProps) {
  const still = useStill();
  const { market, competitors } = sample.report.result;
  const rivals = competitors.slice(0, RIVALS);
  const highest = Math.max(...rivals.map(({ price }) => price));
  const typical = ((market.medianPrice - market.minPrice) / (market.maxPrice - market.minPrice)) * 100;
  return (
    <div className={SCREEN}>
      <Heading>Prices and rivals</Heading>
      <div className="rounded-xl bg-shelf p-2.5">
        <p className="text-xs text-muted">Price range</p>
        <div className="relative mt-7 h-2 rounded-full bg-line">
          <m.div
            initial={still ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            className="h-full origin-left rounded-full bg-brand"
          />
          <span className="absolute -top-5 text-[11px] leading-none font-bold whitespace-nowrap" style={{ left: `${typical}%` }}>
            Typical price {formatPrice(market.medianPrice)}
          </span>
          <span
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand bg-paper"
            style={{ left: `${typical}%` }}
          />
        </div>
        <p className="mt-1.5 flex justify-between text-[11px] text-muted">
          <span>{formatPrice(market.minPrice)}</span>
          <span>{formatPrice(market.maxPrice)}</span>
        </p>
      </div>
      <p className="flex items-baseline justify-between text-xs text-muted">
        <span>Top rivals</span>
        <span>{market.competitorCount} listings</span>
      </p>
      <ul className="space-y-2.5">
        {rivals.map(({ name, price }, index) => (
          <li key={name}>
            <p className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate font-semibold">{name}</span>
              <span className="type-display shrink-0 text-sm">{formatPrice(price)}</span>
            </p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
              <m.div
                initial={still ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  delay: 0.4 + index * 0.15,
                  duration: 0.7,
                  ease: [0.2, 0.8, 0.2, 1],
                }}
                style={{ width: `${(price / highest) * 100}%` }}
                className="h-full origin-left rounded-full bg-brand"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VoiceStep({ sample }: StepProps) {
  const still = useStill();
  const { complaints } = sample.report.insights;
  const { trend } = sample.report.result;
  return (
    <div className={SCREEN}>
      <Heading>What customers say</Heading>
      <p className="text-xs font-semibold text-nogo">Top complaints</p>
      <ul className="flex flex-wrap gap-1.5">
        {complaints.slice(0, COMPLAINTS).map(({ theme }, index) => (
          <m.li
            key={theme}
            initial={still ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: 0.15 + index * 0.2,
              type: "spring",
              stiffness: 420,
              damping: 18,
            }}
            className="rounded-full bg-nogo/10 px-2.5 py-1 text-xs font-semibold text-nogo first-letter:uppercase"
          >
            {theme}
          </m.li>
        ))}
      </ul>
      {trend && (
        <div className="mt-1 rounded-xl bg-shelf p-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold">
            <SourceMark id="tiktok" className="size-4 text-brand" />
            TikTok views
          </p>
          <p className="type-display mt-0.5 text-2xl">{formatCompact(trend.views)}</p>
          <svg
            viewBox="0 0 120 40"
            aria-hidden
            className="mt-1 h-14 w-full overflow-visible text-brand"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
          >
            <m.path
              d={TREND_PATH}
              initial={still ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.5, duration: 1.3, ease: "easeOut" }}
            />
          </svg>
        </div>
      )}
    </div>
  );
}

function SellStep({ sample }: StepProps) {
  const still = useStill();
  const { margin } = sample.report;
  const { suggestedPrice } = sample.report.insights.strategy;
  return (
    <div className={cn(SCREEN, "justify-center text-center")}>
      <p className="text-sm font-semibold text-muted">Your price</p>
      <m.p
        initial={still ? false : { scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}
        className="type-display text-3xl leading-tight"
      >
        Sell yours at <span className="block text-6xl text-brand">{formatPrice(suggestedPrice)}</span>
      </m.p>
      {margin && (
        <m.p
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="rounded-xl bg-shelf px-3 py-2.5 text-sm"
        >
          <span className="type-display text-3xl">{margin.percent}%</span>
          <span className="block font-semibold">profit margin</span>
          <span className="block text-xs text-muted">{formatPrice(margin.profit)} kept per sale, before ads and shipping</span>
        </m.p>
      )}
    </div>
  );
}
