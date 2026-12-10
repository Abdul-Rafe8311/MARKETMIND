"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef } from "react";

type CountUpProps = { to: number; delayMs?: number; durationMs?: number };

/** Counts from 0 when scrolled into view. The final number is in the HTML, for readers without motion. */
export function CountUp({ to, delayMs = 0, durationMs = 1100 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.textContent = "0";
    if (!inView) return;

    const start = performance.now() + delayMs;
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / durationMs));
      element.textContent = String(Math.round(to * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [inView, to, delayMs, durationMs]);

  return (
    <span className="tabular-nums">
      <span className="sr-only">{to}</span>
      <span ref={ref} aria-hidden>
        {to}
      </span>
    </span>
  );
}
