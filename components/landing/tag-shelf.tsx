"use client";

import { useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { assignRows } from "@/lib/shelf-layout";
import { cn, formatPrice } from "@/lib/utils";

const ROW_HEIGHT = 42;
const FIRST_STRING = 14;
const TAG_HEIGHT = 30;
/** Keeps tags off the ends of the rail, in percent. */
const EDGE = 7;
/** Wide enough that tags don't overlap on a phone. */
const SPACING = 0.18;
const DROP_GAP_SECONDS = 0.18;

type Marker = { label: string; price: number; className: string };

type TagShelfProps = {
  prices: number[];
  markers: Marker[];
  /** Drops the tags in one by one, starting this many seconds after the parent's "shown" variant begins. */
  dropAfter?: number;
  className?: string;
};

/** The price shelf without its chart library: tags hanging from a rail at their true prices. */
export function TagShelf({ prices, markers, dropAfter, className }: TagShelfProps) {
  const reduced = useReducedMotion();
  const sorted = prices.toSorted((a, b) => a - b);
  const rows = assignRows(sorted, SPACING);
  const low = sorted[0];
  const range = sorted[sorted.length - 1] - low || 1;
  const left = (price: number) => `${EDGE + ((price - low) / range) * (100 - EDGE * 2)}%`;
  const height = (Math.max(...rows) + 1) * ROW_HEIGHT + FIRST_STRING;

  return (
    <div className={className} role="img" aria-label={`Rival prices from ${formatPrice(low)} to ${formatPrice(low + range)}`}>
      {markers.map(({ label, price, className: colour }) => (
        <p key={label} className="relative h-6 text-sm font-semibold">
          <span style={{ left: left(price) }} className={cn("absolute -translate-x-1/2 whitespace-nowrap", colour)}>
            {label} {formatPrice(price)}
          </span>
        </p>
      ))}
      <div className="h-2 bg-current" />
      <div className="relative" style={{ height }}>
        {markers.map(({ label, price, className: colour }) => (
          <span
            key={label}
            style={{ left: left(price) }}
            className={cn("absolute inset-y-0 border-l-2 border-dashed border-current", colour)}
          />
        ))}
        {sorted.map((price, index) => {
          const stringHeight = rows[index] * ROW_HEIGHT + FIRST_STRING;
          return (
            <m.span
              key={index}
              data-motion
              style={{ left: left(price), zIndex: 5 - rows[index], height: stringHeight + TAG_HEIGHT }}
              className="absolute top-0 flex origin-top -translate-x-1/2 flex-col items-center"
              variants={dropAfter === undefined ? undefined : dropVariants(reduced ? 0 : dropAfter + index * DROP_GAP_SECONDS)}
            >
              <span className="w-px bg-current opacity-40" style={{ height: stringHeight }} />
              <span className="tag-shape grid place-items-center bg-ticket pr-2 pl-1.5 text-on-ticket" style={{ height: TAG_HEIGHT }}>
                <span className="label-type text-lg">${Math.round(price)}</span>
              </span>
            </m.span>
          );
        })}
      </div>
    </div>
  );
}

const dropVariants = (delay: number) => ({
  hidden: { opacity: 0, y: -36, rotate: -14 },
  shown: {
    opacity: 1,
    y: 0,
    rotate: 0,
    transition: { delay, type: "spring" as const, stiffness: 320, damping: 14, opacity: { delay, duration: 0.15 } },
  },
});
