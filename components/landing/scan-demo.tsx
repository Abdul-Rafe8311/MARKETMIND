"use client";

import { RotateCcw } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { useState } from "react";
import { VerdictTag } from "@/components/report/verdict-badge";
import { CountUp } from "./count-up";
import { TagShelf } from "./tag-shelf";

// Made-up numbers for a made-up listing. The demo says so on screen.
const SCORE = 72;
const PRICES = [12, 15, 18, 19, 22, 24, 27, 32, 39];
const TYPICAL_PRICE = 22;
const MARKETPLACES = ["Amazon", "Walmart", "eBay", "Etsy", "Shopify", "TikTok"];

/** Seconds after the demo scrolls into view, one per agent. */
const STARTS = { search: 0.2, competitors: 1.6, reviews: 3.5, strategist: 4.4 };

const AGENTS = [
  { name: "Search", job: "Scans every marketplace at once.", at: STARTS.search },
  { name: "Competitors", job: "Hangs each rival's price on the line.", at: STARTS.competitors },
  { name: "Reviews", job: "Finds what buyers complain about.", at: STARTS.reviews },
  { name: "Strategist", job: "Scores it and makes the call.", at: STARTS.strategist },
];

export function ScanDemo() {
  const [run, setRun] = useState(0);
  // Someone who prefers less motion gets the finished picture, not five seconds of waiting.
  const speed = useReducedMotion() ? 0 : 1;

  return (
    <m.div
      key={run}
      className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.35 }}
    >
      <ol className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-1 lg:content-center lg:gap-y-8">
        {AGENTS.map(({ name, job, at }, index) => (
          <li key={name} className="relative pl-5">
            <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-on-panel/20" />
            <m.span
              aria-hidden
              data-motion
              className="absolute inset-y-0 left-0 w-1 origin-top bg-ticket"
              variants={{ hidden: { scaleY: 0 }, shown: { scaleY: 1, transition: { delay: at * speed, duration: 0.8 * speed } } }}
            />
            <p className="label-type text-2xl">
              {index + 1}. {name}
            </p>
            <p className="mt-1 text-on-panel/75">{job}</p>
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-on-panel/20 bg-on-panel/5 p-4 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <p className="font-bold">
            Insulated tumbler <span className="block text-sm font-normal text-on-panel/75 sm:inline">Demo, with example numbers</span>
          </p>
          <button
            type="button"
            onClick={() => setRun(run + 1)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold transition-colors hover:text-ticket focus-visible:outline-ticket"
          >
            <RotateCcw aria-hidden className="size-4" />
            Replay
          </button>
        </div>

        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {MARKETPLACES.map((name, index) => (
            <MarketplaceLight key={name} name={name} delay={(STARTS.search + 0.3 + index * 0.2) * speed} duration={0.25 * speed} />
          ))}
        </ul>

        <TagShelf
          className="mt-7"
          prices={PRICES}
          markers={[{ label: "Typical", price: TYPICAL_PRICE, className: "text-on-panel" }]}
          dropAfter={STARTS.competitors}
        />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-5 border-t border-on-panel/20 pt-5">
          <m.p
            data-motion
            className="max-w-[24ch]"
            variants={{
              hidden: { opacity: 0, y: 12 },
              shown: { opacity: 1, y: 0, transition: { delay: STARTS.reviews * speed, duration: 0.45 * speed } },
            }}
          >
            <span className="block text-sm text-on-panel/75">Top complaint</span>
            <span className="text-lg leading-tight font-bold">The lid leaks in a bag</span>
          </m.p>
          <div className="flex items-center gap-4">
            <DemoRing speed={speed} />
            <m.div
              data-motion
              variants={{
                hidden: { opacity: 0, scale: 0.3, rotate: -18 },
                shown: {
                  opacity: 1,
                  scale: 1,
                  rotate: -4,
                  transition: { delay: (STARTS.strategist + 1.1) * speed, type: "spring", stiffness: 420, damping: 13 },
                },
              }}
            >
              <VerdictTag verdict="GO" className="py-2.5 pr-7 pl-4 text-5xl" />
            </m.div>
          </div>
        </div>
      </div>
    </m.div>
  );
}

type MarketplaceLightProps = { name: string; delay: number; duration: number };

/** Dim until scanned, then yellow. Two layers, so only opacity animates. */
function MarketplaceLight({ name, delay, duration }: MarketplaceLightProps) {
  return (
    <li className="tag-shape relative bg-on-panel/10 text-center text-sm font-bold">
      <span className="block px-2 py-2">{name}</span>
      <m.span
        aria-hidden
        data-motion
        className="absolute inset-0 bg-ticket px-2 py-2 text-on-ticket"
        variants={{
          hidden: { opacity: 0, scale: 0.85 },
          shown: { opacity: 1, scale: 1, transition: { delay, duration } },
        }}
      >
        {name}
      </m.span>
    </li>
  );
}

const RING = { cx: 60, cy: 60, r: 50 };

function DemoRing({ speed }: { speed: number }) {
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 120 120" aria-hidden className="-rotate-90" fill="none" stroke="currentColor" strokeWidth={14}>
        <circle {...RING} opacity={0.2} />
        <m.circle
          {...RING}
          className="text-ticket"
          variants={{
            hidden: { pathLength: 0 },
            shown: { pathLength: SCORE / 100, transition: { delay: STARTS.strategist * speed, duration: 1 * speed } },
          }}
        />
      </svg>
      <p className="label-type absolute inset-0 grid place-items-center text-4xl">
        <CountUp to={SCORE} delayMs={STARTS.strategist * 1000} durationMs={1000} />
      </p>
    </div>
  );
}
