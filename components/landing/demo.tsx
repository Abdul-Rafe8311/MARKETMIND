"use client";

import { useInView, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { CardId } from "@/lib/agent-progress";
import { EXAMPLE } from "@/lib/example-report";
import { cn, formatPrice } from "@/lib/utils";
import { AGENT_NAMES } from "./agents";
import { ScoreDial } from "./score-dial";
import { SourceMark } from "./source-mark";

type DemoAgent = { id: CardId; start: number; end: number; doing: [string, string]; found: string };

const PRICES = EXAMPLE.competitors.map(({ price }) => price);

/** Seconds into the demo. */
const AGENTS: DemoAgent[] = [
  { id: "google", start: 0.3, end: 3, doing: ["Searching product listings", "Comparing store prices"], found: `${EXAMPLE.listings} listings, ${formatPrice(Math.min(...PRICES))} and up` },
  { id: "amazon", start: 0.8, end: 4.4, doing: ["Opening the top sellers", "Comparing ratings and reviews"], found: "6 close rivals, best rated 4.7" },
  { id: "tiktok", start: 1.2, end: 3.8, doing: ["Looking for videos", "Counting recent views"], found: "1.2M views, and still climbing" },
  { id: "reviews", start: 1.7, end: 5.6, doing: ["Reading Reddit threads", "Grouping the complaints"], found: "Top complaint: the lid leaks" },
];
const VERDICT_AT = 6.4;
const TICK_MS = 100;

export function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const { seconds, replay } = useDemoClock(ref);
  const done = seconds >= VERDICT_AT;
  const share = done ? 1 : AGENTS.reduce((total, agent) => total + progressOf(agent, seconds), 0) / (AGENTS.length + 0.2);

  return (
    <div ref={ref} className="relative">
      <div aria-hidden className="absolute inset-x-[10%] -top-8 h-40 rounded-full bg-ticket/30 blur-[90px]" />
      <div className="relative overflow-hidden rounded-3xl border border-edge bg-panel">
        <div className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-7 sm:pt-6">
          <p>
            <span className="block text-xl font-semibold sm:text-2xl">{EXAMPLE.product}</span>
            <span className="text-sm text-muted">Demonstration with example data, not a real report</span>
          </p>
          <button
            type="button"
            onClick={replay}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-ink/10"
          >
            <RotateCcw aria-hidden className="size-4" />
            Replay
          </button>
        </div>
        <p className="sr-only">
          Four agents check Google Shopping, Amazon, TikTok and reviews, then give the example product a verdict:{" "}
          {EXAMPLE.verdict}, {EXAMPLE.score} out of 100.
        </p>

        <div aria-hidden>
          <div className="mt-4 flex items-center gap-4 px-4 sm:px-7">
            <Bar share={share} className="h-2" />
            <span className="w-12 text-right font-semibold tabular-nums">{Math.round(share * 100)}%</span>
          </div>
          <div className="grid gap-4 p-4 sm:p-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {AGENTS.map((agent) => (
                <AgentTile key={agent.id} agent={agent} seconds={seconds} />
              ))}
            </div>
            <div className="relative min-h-[27rem] overflow-hidden rounded-2xl border border-edge bg-shelf">
              {done ? <Verdict /> : <Waiting seconds={seconds} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Starts when the demo scrolls into view. Someone who prefers less motion gets the result at once. */
function useDemoClock(ref: RefObject<HTMLElement | null>) {
  const inView = useInView(ref, { amount: 0.3, once: true });
  const reduced = useReducedMotion();
  const [ticks, setTicks] = useState(0);
  const seconds = (ticks * TICK_MS) / 1000;
  const running = inView && seconds < VERDICT_AT;

  useEffect(() => {
    if (!running) return;
    if (reduced) return setTicks((VERDICT_AT * 1000) / TICK_MS);
    const timer = setInterval(() => setTicks((count) => count + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [running, reduced]);

  return { seconds, replay: () => setTicks(0) };
}

function progressOf({ start, end }: DemoAgent, seconds: number): number {
  return Math.min(1, Math.max(0, (seconds - start) / (end - start)));
}

function AgentTile({ agent, seconds }: { agent: DemoAgent; seconds: number }) {
  const { id, doing, found } = agent;
  const progress = progressOf(agent, seconds);
  const working = progress > 0 && progress < 1;
  const done = progress === 1;
  const log = done ? [...doing, found] : doing.slice(0, progress === 0 ? 0 : progress < 0.5 ? 1 : 2);

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border p-4 transition-[background-color,border-color,box-shadow] duration-500 sm:min-h-52 sm:p-5",
        working && "border-ticket bg-hero shadow-[0_0_40px_-6px] shadow-ticket/70",
        done && "border-ticket/40 bg-hero/60",
        progress === 0 && "border-line bg-shelf",
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cn("grid size-11 place-items-center rounded-xl transition-colors duration-500", progress === 0 ? "bg-line text-muted" : "bg-ticket text-on-ticket")}>
          <SourceMark id={id} />
        </span>
        {done && (
          <m.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="grid size-7 place-items-center rounded-full bg-ink text-paper"
          >
            <Check className="size-4" strokeWidth={3.5} />
          </m.span>
        )}
        {working && <span className="size-2.5 animate-ping rounded-full bg-glow" />}
      </div>
      <p className="mt-4 text-lg font-semibold">{AGENT_NAMES[id]} Agent</p>
      <ul className="mt-2 mb-4 min-h-[4.75rem] space-y-1 text-sm">
        {progress === 0 && <li className="text-muted">Getting ready</li>}
        {log.map((line) => (
          <li key={line} className={cn("animate-appear", line === found ? "font-semibold" : "text-muted")}>
            {line}
          </li>
        ))}
      </ul>
      <Bar share={progress} className="mt-auto h-1" />
    </div>
  );
}

function Bar({ share, className }: { share: number; className: string }) {
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-line", className)}>
      <div
        className="h-full origin-left rounded-full bg-linear-to-r from-ticket to-glow transition-transform duration-200 ease-linear"
        style={{ transform: `scaleX(${share})` }}
      />
    </div>
  );
}

function Waiting({ seconds }: { seconds: number }) {
  const finished = AGENTS.filter((agent) => progressOf(agent, seconds) === 1).length;
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-6 p-6 text-center">
      <div className="relative grid size-36 place-items-center rounded-full border border-dashed border-edge">
        <span className="absolute inset-3 animate-pulse rounded-full bg-ticket/15" />
        <span className="display-type relative text-4xl tabular-nums">{finished}/4</span>
      </div>
      <p className="max-w-[24ch] text-muted">{finished === 4 ? "Weighing up the evidence" : "The verdict lands when all four agents report back"}</p>
    </div>
  );
}

function Verdict() {
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      className="flex h-full flex-col gap-5 bg-radial-[ellipse_at_top] from-hero to-shelf p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="display-type text-7xl text-go">{EXAMPLE.verdict}</p>
          <p className="mt-2 max-w-[26ch] text-sm text-ink/85">Strong demand, and a complaint you can fix.</p>
        </div>
        <ScoreDial score={EXAMPLE.score} className="size-28" />
      </div>
      <div className="border-t border-line pt-4">
        <p className="text-sm text-muted">Competitor prices</p>
        <PriceBars className="mt-3 h-36" />
      </div>
      <div className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-4">
        <p>
          <span className="block text-sm text-muted">Sell yours at</span>
          <span className="display-type text-3xl">{formatPrice(EXAMPLE.suggestedPrice)}</span>
        </p>
        <p>
          <span className="block text-sm text-muted">Buyers complain</span>
          <span className="font-semibold">{EXAMPLE.complaints[0].theme}</span>
        </p>
      </div>
    </m.div>
  );
}

type PriceBarsProps = { className?: string; labelled?: boolean };

/** Every rival's price next to the suggested one, cheapest first. */
export function PriceBars({ className, labelled = false }: PriceBarsProps) {
  const bars = [
    ...EXAMPLE.competitors.map(({ name, price }) => ({ name, price, yours: false })),
    { name: "Yours", price: EXAMPLE.suggestedPrice, yours: true },
  ].toSorted((a, b) => a.price - b.price);
  const highest = Math.max(...bars.map(({ price }) => price));

  return (
    <ul className={cn("flex items-end gap-1.5 sm:gap-3", className)}>
      {bars.map(({ name, price, yours }, index) => (
        <li key={name} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
          <span className={cn("mb-1 text-xs tabular-nums sm:text-sm", yours ? "font-bold" : "text-muted")}>${Math.round(price)}</span>
          <m.span
            aria-hidden
            data-motion
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: index * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
            className={cn("block min-h-0 origin-bottom rounded-t-md", yours ? "bg-ticket" : "bg-glow/30")}
            style={{ height: `${(price / highest) * 78}%` }}
          />
          {labelled && <span className={cn("mt-2 truncate text-xs", yours ? "font-bold" : "text-muted")}>{name.split(" ")[0]}</span>}
        </li>
      ))}
    </ul>
  );
}
