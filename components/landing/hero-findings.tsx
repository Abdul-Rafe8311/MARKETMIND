"use client";

import { useRef } from "react";
import type { CardId } from "@/lib/agent-progress";
import { EXAMPLE } from "@/lib/example-report";
import { cn, formatPrice } from "@/lib/utils";
import { AGENT_NAMES } from "./agents";
import { SourceMark } from "./source-mark";
import { useTurns } from "./use-turns";

const FINDINGS: { id: CardId; text: string; place: string }[] = [
  { id: "google", text: `${EXAMPLE.listings} listings`, place: "top-[15%] left-[4%] lg:left-[16%]" },
  { id: "amazon", text: `Typical price ${formatPrice(EXAMPLE.typicalPrice)}`, place: "top-[26%] right-[3%]" },
  { id: "tiktok", text: "1.2M views", place: "top-[56%] left-[3%] lg:top-[70%] lg:left-[22%]" },
  { id: "reviews", text: "Buyers say the lid leaks", place: "top-[67%] right-[3%] lg:top-[58%]" },
];

/** What each agent found, pinned around the product and lit one at a time. */
export function HeroFindings() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useTurns(ref, FINDINGS.length, 1800);

  return (
    <div ref={ref} aria-hidden className="absolute inset-0">
      {FINDINGS.map(({ id, text, place }, index) => (
        <div
          key={id}
          onPointerEnter={() => setActive(index)}
          className={cn(
            "absolute flex animate-pop items-center gap-3 rounded-xl border p-2.5 pr-4 backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-500",
            index === active ? "border-glow/70 bg-ticket shadow-[0_0_48px] shadow-ticket/60" : "border-ink/15 bg-paper/70",
            place,
          )}
          style={{ animationDelay: `${700 + index * 160}ms` }}
        >
          <SourceMark id={id} />
          <span className="text-sm leading-tight">
            <span className={cn("block transition-colors", index === active ? "text-ink/90" : "text-muted")}>{AGENT_NAMES[id]}</span>
            <span className="block font-semibold">{text}</span>
          </span>
        </div>
      ))}
      <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 animate-rise items-center gap-4 rounded-2xl border border-ink/15 bg-paper/80 py-2.5 pr-5 pl-2.5 whitespace-nowrap backdrop-blur-md [animation-delay:1500ms] lg:bottom-[9%]">
        <span className="rounded-lg bg-go-fill px-3 py-2 text-xl font-bold text-on-go">{EXAMPLE.verdict}</span>
        <span className="text-sm leading-tight">
          <span className="block font-semibold">{EXAMPLE.score}/100</span>
          <span className="text-muted">Example: {EXAMPLE.product.toLowerCase()}</span>
        </span>
      </div>
    </div>
  );
}
