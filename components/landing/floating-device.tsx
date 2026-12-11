"use client";

import { useScroll, useSpring, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SPRING = { stiffness: 90, damping: 24 };

type FloatingDeviceProps = {
  /** Degrees it's turned as it arrives. It turns the other way as it leaves. */
  turn: number;
  /** How many pixels it travels against the scroll. Nearer things travel further. */
  travel?: number;
  /** Skips the hover, for a device that moves on its own. */
  calm?: boolean;
  className?: string;
  children: ReactNode;
};

/** Swings in as it's scrolled to, then hovers. */
export function FloatingDevice({ turn, travel = 70, calm = false, className, children }: FloatingDeviceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const progress = useSpring(scrollYProgress, SPRING);
  const y = useTransform(progress, [0, 1], [travel, -travel]);
  const rotateY = useTransform(progress, [0, 0.5, 1], [turn * 2.2, turn * 0.6, -turn]);
  const rotateX = useTransform(progress, [0, 0.5, 1], [14, 3, -8]);
  const scale = useTransform(progress, [0, 0.35], [0.86, 1]);
  const opacity = useTransform(progress, [0, 0.22], [0, 1]);

  return (
    <div ref={ref} className={cn("[perspective:1400px]", className)}>
      <m.div data-motion style={{ y, rotateY, rotateX, scale, opacity }} className="will-change-transform motion-reduce:transform-none! motion-reduce:opacity-100!">
        <div className={calm ? undefined : "animate-float"}>{children}</div>
      </m.div>
    </div>
  );
}
