"use client";

import { useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { useRef, type ReactNode } from "react";

/** A report in a browser window, rising as it's scrolled to. */
export function HeroReport({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.2"] });
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1]);

  return (
    <div ref={ref} className="[perspective:1600px]">
      <m.div
        style={{ y, rotateX, scale }}
        className="tone-blush origin-top overflow-hidden rounded-3xl shadow-lift will-change-transform motion-reduce:transform-none!"
      >
        <div aria-hidden className="flex h-11 items-center gap-2 border-b border-line bg-paper px-5">
          <span className="size-3 rounded-full bg-nogo-fill" />
          <span className="size-3 rounded-full bg-risky-fill" />
          <span className="size-3 rounded-full bg-go-fill" />
        </div>
        <div className="space-y-4 p-3 sm:p-6">{children}</div>
      </m.div>
    </div>
  );
}
