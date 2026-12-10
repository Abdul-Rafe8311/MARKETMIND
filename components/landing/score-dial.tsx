"use client";

import * as m from "framer-motion/m";
import { cn } from "@/lib/utils";
import { CountUp } from "./count-up";

const RING = { cx: 60, cy: 60, r: 52, pathLength: 1 };

/** A score out of 100, drawn and counted up the first time it's seen. */
export function ScoreDial({ score, className }: { score: number; className?: string }) {
  return (
    <div className={cn("relative size-32 shrink-0", className)}>
      <svg viewBox="0 0 120 120" aria-hidden className="-rotate-90" fill="none" strokeWidth={9} strokeLinecap="round">
        <circle {...RING} className="stroke-line" />
        <m.circle
          cx={60}
          cy={60}
          r={52}
          className="stroke-go"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: score / 100 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="display-type block text-4xl">
          <CountUp to={score} />
        </span>
        <span className="text-sm text-muted">out of 100</span>
      </p>
    </div>
  );
}
