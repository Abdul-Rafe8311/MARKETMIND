"use client";

import { useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { useRef, type ReactNode } from "react";

/** On a wide screen, leans back below the fold, then rises and straightens as it scrolls up. */
export function TiltIn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.15"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [20, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [72, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

  return (
    <div ref={ref} className="[perspective:1800px]">
      <m.div data-motion style={{ rotateX, y, scale }} className="origin-top will-change-transform max-lg:transform-none! motion-reduce:transform-none!">
        {children}
      </m.div>
    </div>
  );
}
