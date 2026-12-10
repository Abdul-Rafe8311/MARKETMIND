"use client";

import { Check, MessageSquareQuote, Music2, Package, ShoppingBag, X, type LucideIcon } from "lucide-react";
import { useInView, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";

const CYCLE_MS = 2000;

type Word = { label: string; Icon: LucideIcon; fill: string };
type Part = { text: string; word: Word; after?: string };

const SOURCE = "bg-ticket text-on-ticket";

const PARTS: Part[] = [
  { text: "Before you stock it, MarketMind checks ", word: { label: "Amazon", Icon: Package, fill: SOURCE } },
  { text: " ", word: { label: "Google Shopping", Icon: ShoppingBag, fill: SOURCE } },
  { text: " ", word: { label: "TikTok", Icon: Music2, fill: SOURCE } },
  { text: " and ", word: { label: "real reviews", Icon: MessageSquareQuote, fill: SOURCE }, after: "," },
  { text: " then tells you ", word: { label: "GO", Icon: Check, fill: "bg-go-fill text-on-go" } },
  { text: " or ", word: { label: "NO-GO", Icon: X, fill: "bg-nogo-fill text-on-nogo" }, after: "." },
];

/** The whole product in one sentence. A frame follows the pointer from word to word. */
export function CheckSentence() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [active, setActive] = useState(0);
  useCycleOnTouch(ref, setActive);

  return (
    <p ref={ref} className="label-type text-3xl leading-[1.75] @2xl:text-5xl @2xl:leading-[1.75]">
      {PARTS.map(({ text, word, after }, index) => (
        <Fragment key={word.label}>
          {text}
          <span className="whitespace-nowrap">
            <CheckWord word={word} active={index === active} onPoint={() => setActive(index)} />
            {after}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

type CheckWordProps = { word: Word; active: boolean; onPoint: () => void };

function CheckWord({ word, active, onPoint }: CheckWordProps) {
  const { label, Icon, fill } = word;
  const content: ReactNode = (
    <>
      <Icon aria-hidden className="size-[0.8em] shrink-0" strokeWidth={2.75} />
      {label}
    </>
  );
  const box = "inline-flex items-center gap-[0.25em] px-[0.35em] py-[0.18em] leading-none";
  return (
    <span onPointerEnter={onPoint} className={cn(box, "relative mx-[0.06em] bg-ink/10 align-baseline")}>
      {content}
      {/* The filled copy fades in on top, so nothing but opacity animates. */}
      <span
        aria-hidden
        className={cn(box, fill, "absolute inset-0 transition-opacity duration-200", active ? "opacity-100" : "opacity-0")}
      >
        {content}
      </span>
      {active && (
        <m.span
          aria-hidden
          layoutId="check-frame"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="pointer-events-none absolute -inset-1.5 border-2 border-ink"
        />
      )}
    </span>
  );
}

/** Nothing to hover with on a phone, so the words take turns. */
function useCycleOnTouch(ref: RefObject<HTMLElement | null>, setActive: (next: (index: number) => number) => void) {
  const inView = useInView(ref);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!inView || reduced || !window.matchMedia("(hover: none)").matches) return;
    const timer = setInterval(() => setActive((index) => (index + 1) % PARTS.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [inView, reduced, setActive]);
}
