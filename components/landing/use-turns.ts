"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useState, type RefObject } from "react";

/** Moves through `count` items in turn, while they're on screen. Returns the current one, and a way to pick one. */
export function useTurns(ref: RefObject<HTMLElement | null>, count: number, everyMs: number) {
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const timer = setTimeout(() => setActive((active + 1) % count), everyMs);
    return () => clearTimeout(timer);
  }, [inView, reduced, active, count, everyMs]);

  return [active, setActive] as const;
}
