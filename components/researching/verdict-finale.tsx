"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ScoreRing } from "@/components/report/score-ring";
import { VERDICT_TEXT } from "@/components/report/verdict-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Outcome } from "./use-live-task";

// Long enough to see the last line light up and the Decision Agent choose.
const PAUSE_MS = 1500;

type VerdictFinaleProps = { reportId: string; outcome: Extract<Outcome, { status: "done" }> };

export function VerdictFinale({ reportId, outcome: { verdict, score, reason } }: VerdictFinaleProps) {
  const [shown, setShown] = useState(false);
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), PAUSE_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!shown) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, [shown]);

  if (!shown) return null;
  return (
    <section
      ref={card}
      role="status"
      className={cn(
        "relative mt-6 flex animate-reveal flex-col items-center gap-6 overflow-hidden rounded-2xl border border-current bg-panel p-6 text-center sm:flex-row sm:p-10 sm:text-left",
        VERDICT_TEXT[verdict],
      )}
    >
      <div aria-hidden className="absolute -inset-x-10 -top-32 h-64 bg-current opacity-20 blur-3xl" />
      <ScoreRing score={score} className="relative size-32 sm:size-40" />
      <div className="relative min-w-0 flex-1">
        <p className="label-type text-7xl sm:text-8xl">{verdict}</p>
        <p className="mt-3 max-w-[60ch] text-lg text-ink">{reason}</p>
      </div>
      <Button asChild variant="ticket" className="relative w-full sm:w-auto">
        <Link href={`/report/${reportId}`}>View full report</Link>
      </Button>
    </section>
  );
}
