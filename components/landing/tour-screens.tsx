"use client";

import { useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Search, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { VERDICT_FILL } from "@/components/report/verdict-badge";
import type { Sample } from "@/lib/samples";
import { cn, formatPrice } from "@/lib/utils";
import { CountUp } from "./count-up";
import { SourceMark } from "./source-mark";

// What's on these screens comes from a real sample report.

/** The five competitors the Competitors and Price screens show, by their place in the report. */
const RIVAL_PICKS = [0, 1, 2, 3, 5];

export const SOURCES = [
  { name: "Google Shopping", mark: "google" },
  { name: "Amazon", mark: "amazon" },
  { name: "Reddit", mark: "reviews" },
  { name: "TikTok", mark: "tiktok" },
] as const;

const SCREEN = "flex h-full flex-col gap-4";

/** Whether motion is off. Screens then show how they end. */
function useStill(): boolean {
  return useReducedMotion() === true;
}

function Heading({ children }: { children: ReactNode }) {
  return <p className="type-h3">{children}</p>;
}

/** Text that types itself out. */
export function Typed({ text, still }: { text: string; still: boolean }) {
  const [length, setLength] = useState(still ? text.length : 0);

  useEffect(() => {
    if (still) return;
    let next = 0;
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      interval = setInterval(() => {
        next += 1;
        setLength(next);
        if (next >= text.length) clearInterval(interval);
      }, 90);
    }, 350);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, [text, still]);

  return <>{text.slice(0, still ? text.length : length)}</>;
}

export function SearchScreen({ query }: { query: string }) {
  const still = useStill();
  return (
    <div className={SCREEN}>
      <Heading>What are you selling?</Heading>
      <div className="flex items-center gap-3 rounded-2xl border-2 border-line p-2 pl-4">
        <Search aria-hidden className="size-5 shrink-0 text-muted" />
        <p className="min-w-0 flex-1 truncate text-lg font-semibold">
          <Typed text={query} still={still} />
          {!still && <span aria-hidden className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 animate-blink bg-ink" />}
        </p>
        <span className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-on-brand">Research</span>
      </div>
      <ul className="space-y-2.5">
        {SOURCES.map(({ name, mark }, index) => (
          <m.li
            key={name}
            initial={still ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.3 + index * 0.5, duration: 0.35 }}
            className="flex items-center gap-3 rounded-2xl bg-shelf px-4 py-3"
          >
            <SourceMark id={mark} className="size-5 text-brand" />
            <span className="flex-1 font-semibold">{name}</span>
            <m.span
              initial={still ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.6 + index * 0.5, type: "spring", stiffness: 500, damping: 18 }}
              className="grid size-6 place-items-center rounded-full bg-brand text-on-brand"
            >
              <Check aria-hidden className="size-3.5" strokeWidth={3.5} />
            </m.span>
          </m.li>
        ))}
      </ul>
    </div>
  );
}

export function CompetitorsScreen({ sample }: { sample: Sample }) {
  const still = useStill();
  const { competitors, market } = sample.report.result;
  const rivals = RIVAL_PICKS.map((index) => competitors[index]);
  const highest = Math.max(...rivals.map(({ price }) => price));
  return (
    <div className={SCREEN}>
      <div className="flex items-end justify-between gap-4">
        <Heading>Who you&apos;re up against</Heading>
        <p className="text-sm whitespace-nowrap text-muted">{market.competitorCount} listings</p>
      </div>
      <ul className="space-y-4">
        {rivals.map(({ name, price }, index) => (
          <li key={name}>
            <p className="flex items-baseline justify-between gap-4 text-sm">
              <span className="truncate font-semibold">{name}</span>
              <span className="type-display shrink-0 text-lg">{formatPrice(price)}</span>
            </p>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
              <m.div
                initial={still ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.2 + index * 0.15, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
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

export function ReviewsScreen({ sample }: { sample: Sample }) {
  const still = useStill();
  const { complaintCount, praiseCount } = sample.report.result;
  const { complaints, praises } = sample.report.insights;
  return (
    <div className={SCREEN}>
      <Heading>What customers say</Heading>
      <ThemeChips
        icon={<ThumbsDown aria-hidden className="size-4" />}
        label="complaints"
        count={complaintCount}
        themes={complaints.slice(0, 4).map(({ theme }) => theme)}
        tone="bg-nogo/10 text-nogo"
        still={still}
        delay={0}
      />
      <ThemeChips
        icon={<ThumbsUp aria-hidden className="size-4" />}
        label="things they like"
        count={praiseCount}
        themes={praises.slice(0, 3).map(({ theme }) => theme)}
        tone="bg-go/12 text-go"
        still={still}
        delay={1.4}
      />
    </div>
  );
}

type ThemeChipsProps = {
  icon: ReactNode;
  label: string;
  count: number;
  themes: string[];
  tone: string;
  still: boolean;
  delay: number;
};

function ThemeChips({ icon, label, count, themes, tone, still, delay }: ThemeChipsProps) {
  return (
    <div>
      <p className="flex items-center gap-2 font-semibold">
        <span className={cn("grid size-8 place-items-center rounded-full", tone)}>{icon}</span>
        <span className="type-display text-3xl">
          <CountUp to={count} delayMs={delay * 1000} />
        </span>
        {label}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {themes.map((theme, index) => (
          <m.li
            key={theme}
            initial={still ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delay + 0.2 + index * 0.18, type: "spring", stiffness: 420, damping: 22 }}
            className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold first-letter:uppercase", tone)}
          >
            {theme}
          </m.li>
        ))}
      </ul>
    </div>
  );
}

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
