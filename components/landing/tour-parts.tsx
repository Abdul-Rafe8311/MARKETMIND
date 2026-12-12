"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";

// What's on the tour screens comes from a real sample report.

/** The five competitors the Competitors and Price screens show, by their place in the report. */
export const RIVAL_PICKS = [0, 1, 2, 3, 5];

export const SOURCES = [
  { name: "Google Shopping", mark: "google" },
  { name: "Amazon", mark: "amazon" },
  { name: "Reddit", mark: "reviews" },
  { name: "TikTok", mark: "tiktok" },
] as const;

export const SCREEN = "flex h-full flex-col gap-4";

/** Whether motion is off. Screens then show how they end. */
export function useStill(): boolean {
  return useReducedMotion() === true;
}

export function Heading({ children }: { children: ReactNode }) {
  return <p className="type-h3">{children}</p>;
}

/** Text that types itself out. */
export function Typed({ text, still }: { text: string; still: boolean }) {
  const [length, setLength] = useState(still ? text.length : 0);

  useEffect(() => {
    if (still) return;
    let next = 0;
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      interval = setInterval(() => {
        next += 1;
        setLength(next);
        if (next >= text.length) clearInterval(interval);
      }, 90);
    }, 350);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, [text, still]);

  return <>{text.slice(0, still ? text.length : length)}</>;
}
