"use client";

import * as m from "framer-motion/m";
import { Check, Search, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import type { Sample } from "@/lib/samples";
import { cn, formatPrice } from "@/lib/utils";
import { CountUp } from "./count-up";
import { SourceMark } from "./source-mark";
import { Heading, RIVAL_PICKS, SCREEN, SOURCES, Typed, useStill } from "./tour-parts";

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
