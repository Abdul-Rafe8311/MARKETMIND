"use client";

import { AnimatePresence, useInView, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Sample } from "@/lib/samples";
import { cn } from "@/lib/utils";
import { PriceScreen, VerdictScreen } from "./tour-price-screens";
import { CompetitorsScreen, ReviewsScreen, SearchScreen } from "./tour-screens";

const STEP_MS = 5000;
const PAUSE_MS = 8000;
const LOOP_PAUSE_MS = 1200;

type Step = { label: string; screen: (sample: Sample) => ReactNode };

const STEPS: Step[] = [
  { label: "Search", screen: (sample) => <SearchScreen query={sample.name.toLowerCase()} /> },
  { label: "Competitors", screen: (sample) => <CompetitorsScreen sample={sample} /> },
  { label: "Reviews", screen: (sample) => <ReviewsScreen sample={sample} /> },
  { label: "Price", screen: (sample) => <PriceScreen sample={sample} /> },
  { label: "Verdict", screen: (sample) => <VerdictScreen sample={sample} /> },
];

const LAST = STEPS.length - 1;

const SLIDE = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -40 }),
};

/** Walks through the five steps by itself while it's on screen. A click picks a step and holds the tour for a while. */
function useTour(inView: boolean, still: boolean) {
  const [active, setActive] = useState(0);
  const [finished, setFinished] = useState(false);
  const [heldAt, setHeldAt] = useState<number | null>(null);
  const direction = useRef(1);
  const held = heldAt !== null;
  const playing = inView && !still && !held;

  useEffect(() => {
    if (still) setActive(LAST);
  }, [still]);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeldAt(null), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [heldAt, held]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        if (finished) {
          direction.current = -1;
          setFinished(false);
          setActive(0);
        } else if (active === LAST) {
          setFinished(true);
        } else {
          direction.current = 1;
          setActive(active + 1);
        }
      },
      finished ? LOOP_PAUSE_MS : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [playing, active, finished]);

  function pick(index: number) {
    direction.current = index >= active ? 1 : -1;
    setFinished(false);
    setActive(index);
    setHeldAt(Date.now());
  }

  return { active, finished, playing, pick, direction };
}

/** MarketMind's own screens, walking through a sample research. */
export function ProductTour({ sample }: { sample: Sample }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const still = useReducedMotion() === true;
  const { active, finished, playing, pick, direction } = useTour(inView, still);

  return (
    <div ref={ref}>
      <div className="tone-light overflow-hidden rounded-3xl border-2 border-brand shadow-lift">
        <div className="flex h-11 items-center justify-between gap-3 border-b border-line bg-shelf px-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <span aria-hidden className="size-2.5 rounded-full bg-brand" />
            Researching: {sample.name.toLowerCase()}
          </p>
          <p className="text-muted">
            Step {active + 1} of {STEPS.length}
          </p>
        </div>
        <div role="tabpanel" id="tour-panel" aria-labelledby={`tour-tab-${active}`} className="relative h-[23rem] overflow-hidden">
          <AnimatePresence initial={false} custom={direction.current}>
            <m.div
              key={active}
              custom={direction.current}
              variants={SLIDE}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
              className="absolute inset-0 p-5 sm:p-6"
            >
              {STEPS[active].screen(sample)}
            </m.div>
          </AnimatePresence>
        </div>
      </div>
      <Tabs active={active} finished={finished} playing={playing} onPick={pick} />
    </div>
  );
}

type TabsProps = { active: number; finished: boolean; playing: boolean; onPick: (index: number) => void };

function Tabs({ active, finished, playing, onPick }: TabsProps) {
  const list = useRef<HTMLDivElement>(null);

  // On a narrow screen the row scrolls, so keep the current tab in it.
  useEffect(() => {
    const tab = list.current?.children[active];
    if (!(tab instanceof HTMLElement) || !list.current) return;
    list.current.scrollTo({ left: tab.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  return (
    <div ref={list} role="tablist" aria-label="Steps of a research" className="relative mt-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:justify-between">
      {STEPS.map(({ label }, index) => {
        const selected = index === active;
        const done = finished || index < active;
        return (
          <button
            key={label}
            id={`tour-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="tour-panel"
            onClick={() => onPick(index)}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors sm:text-base",
              selected && !finished ? "bg-brand text-on-brand" : "text-ink hover:bg-ink/8",
            )}
          >
            <Marker done={done} selected={selected && !finished} playing={playing} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** A ring that fills over the step, then a tick. */
function Marker({ done, selected, playing }: { done: boolean; selected: boolean; playing: boolean }) {
  if (done) {
    return (
      <span aria-hidden className="grid size-5 place-items-center rounded-full bg-brand text-on-brand">
        <Check className="size-3" strokeWidth={4} />
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 -rotate-90" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round">
      <circle cx={12} cy={12} r={9} opacity={selected ? 0.3 : 0.25} />
      {selected && (
        <m.circle
          key={String(playing)}
          cx={12}
          cy={12}
          r={9}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: playing ? 1 : 0 }}
          transition={{ duration: playing ? STEP_MS / 1000 : 0, ease: "linear" }}
        />
      )}
    </svg>
  );
}
