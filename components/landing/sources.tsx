"use client";

import { LayoutGroup } from "framer-motion";
import * as m from "framer-motion/m";
import { useRef } from "react";
import type { CardId } from "@/lib/agent-progress";
import { cn } from "@/lib/utils";
import { SourceMark } from "./source-mark";
import { useTurns } from "./use-turns";

const SOURCES: { id: CardId; name: string; detail: string }[] = [
  { id: "google", name: "Google Shopping", detail: "Listings and prices across stores" },
  { id: "amazon", name: "Amazon", detail: "Rivals, ratings and review counts" },
  { id: "tiktok", name: "TikTok", detail: "Video views and fresh interest" },
  { id: "reviews", name: "Reddit and reviews", detail: "What buyers say when it goes wrong" },
];

/** Where the evidence comes from. The highlight moves along by itself, and follows the pointer. */
export function Sources() {
  const ref = useRef<HTMLUListElement>(null);
  const [active, setActive] = useTurns(ref, SOURCES.length, 2200);

  return (
    <section aria-label="Research sources" className="border-y border-line bg-panel px-4 sm:px-8">
      <LayoutGroup>
        <ul ref={ref} className="mx-auto grid max-w-[1240px] grid-cols-2 lg:grid-cols-4">
          {SOURCES.map(({ id, name, detail }, index) => (
            <li key={id} onPointerEnter={() => setActive(index)} className="relative p-4 py-7 sm:p-8 sm:py-11">
              {index === active && (
                <m.span
                  aria-hidden
                  layoutId="source-highlight"
                  transition={{ type: "spring", stiffness: 180, damping: 26 }}
                  className="absolute inset-0 bg-linear-to-b from-ticket/5 to-ticket/35 shadow-[inset_0_-3px] shadow-ticket"
                />
              )}
              <SourceMark id={id} className={cn("relative size-9 transition-colors duration-500 sm:size-11", index === active ? "text-ink" : "text-muted")} />
              <p className="relative mt-5 text-lg leading-tight font-semibold sm:text-2xl">{name}</p>
              <p className="relative mt-1.5 text-sm text-muted sm:text-base">{detail}</p>
            </li>
          ))}
        </ul>
      </LayoutGroup>
    </section>
  );
}
