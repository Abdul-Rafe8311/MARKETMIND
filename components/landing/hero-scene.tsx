"use client";

import { AnimatePresence, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import * as m from "framer-motion/m";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Sample } from "@/lib/samples";
import { formatCount, formatPrice } from "@/lib/utils";
import { AppDemo, LAST_PHASE, PHASE_MS } from "./app-demo";
import { Phone } from "./device-frames";

/**
 * The man. This is a drawn stand-in. To use a photo, save a cut-out as public/hero-shopper.webp
 * (transparent background, facing right, pointing right) and point `src` at it.
 */
const SHOPPER = {
  src: "/hero-shopper.svg",
  width: 430,
  height: 760,
  alt: "A smiling man holding a MarketMind shopping bag and pointing at a phone",
};

const PARALLAX_PX = 14;
const SPRING = { stiffness: 80, damping: 20 };
const DOTS = "radial-gradient(circle, color-mix(in oklab, var(--on-brand) 22%, transparent) 1.2px, transparent 1.6px)";

/** Which screen of the app is showing. Moves on by itself while the scene is on screen, and stops at the last one for people who avoid motion. */
function useDemoPhase(ref: React.RefObject<HTMLElement | null>, still: boolean): number {
  const inView = useInView(ref);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!inView || still) return;
    const timer = setTimeout(() => setPhase((phase + 1) % PHASE_MS.length), PHASE_MS[phase]);
    return () => clearTimeout(timer);
  }, [inView, still, phase]);

  return still ? LAST_PHASE : phase;
}

/** A man with a shopping bag points at a phone that shows the app, one screen after another. */
export function HeroScene({ sample }: { sample: Sample }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion() === true;
  const phase = useDemoPhase(ref, still);
  const { market } = sample.report.result;
  const { score } = sample.report;

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, SPRING);
  const y = useSpring(pointerY, SPRING);

  // Only a mouse moves it. A finger scrolling the page shouldn't.
  function follow(event: PointerEvent<HTMLDivElement>) {
    if (still || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - box.left) / box.width - 0.5) * 2);
    pointerY.set(((event.clientY - box.top) / box.height - 0.5) * 2);
  }

  function rest() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <div
      ref={ref}
      onPointerMove={follow}
      onPointerLeave={rest}
      className="tone-brand relative isolate mx-auto h-[31rem] w-full max-w-[34rem] overflow-hidden rounded-[2rem] bg-paper sm:h-[37rem]"
    >
      <Dots />
      <Layer x={x} y={y} depth={0.5} className="absolute bottom-0 left-0 h-[84%] w-[58%] sm:h-[92%]">
        <Image
          src={SHOPPER.src}
          width={SHOPPER.width}
          height={SHOPPER.height}
          alt={SHOPPER.alt}
          priority
          unoptimized
          className="h-full w-full object-contain object-bottom"
        />
      </Layer>
      <Layer x={x} y={y} depth={1} className="absolute right-5 bottom-6 z-10 sm:right-6 sm:bottom-10">
        <div className="rotate-6">
          <div aria-hidden className="animate-float">
            <Phone className="w-[13.25rem] sm:w-[15rem]" screenClassName="px-3 pt-9 pb-3">
              <AnimatePresence mode="wait">
                <AppDemo sample={sample} phase={phase} />
              </AnimatePresence>
            </Phone>
          </div>
        </div>
      </Layer>
      <AnimatePresence>
        {phase >= 1 && (
          <Chip key="verdict" x={x} y={y} className="top-[8%] right-[6%]">
            <span className="text-go">GO</span> {score}
          </Chip>
        )}
        {phase >= 2 && (
          <Chip key="listings" x={x} y={y} className="top-[22%] left-[4%]">
            {formatCount(market.competitorCount)} listings
          </Chip>
        )}
        {phase >= 3 && (
          <Chip key="price" x={x} y={y} className="bottom-[5%] left-[5%]">
            {formatPrice(market.medianPrice)} typical price
          </Chip>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Dots that thin out away from the man, like a dithered picture. */
function Dots() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      <div className="absolute inset-0 opacity-70" style={{ backgroundImage: DOTS, backgroundSize: "14px 14px" }} />
      <div
        className="absolute inset-0 mask-[radial-gradient(circle_at_30%_70%,black,transparent_65%)]"
        style={{ backgroundImage: DOTS, backgroundSize: "7px 7px" }}
      />
    </div>
  );
}

type LayerProps = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  depth: number;
  className: string;
  children: ReactNode;
};

/** Moves with the mouse. Nearer things move further. */
function Layer({ x, y, depth, className, children }: LayerProps) {
  const dx = useTransform(x, (value) => value * PARALLAX_PX * depth);
  const dy = useTransform(y, (value) => value * PARALLAX_PX * depth);
  return (
    <m.div style={{ x: dx, y: dy }} className={className}>
      {children}
    </m.div>
  );
}

type ChipProps = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  className: string;
  children: ReactNode;
};

function Chip({ x, y, className, children }: ChipProps) {
  const dx = useTransform(x, (value) => value * PARALLAX_PX * 1.6);
  const dy = useTransform(y, (value) => value * PARALLAX_PX * 1.6);
  return (
    <m.div style={{ x: dx, y: dy }} className={`absolute z-20 ${className}`}>
      <m.p
        aria-hidden
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 400, damping: 18 }}
        className="tone-light type-display rounded-full px-3.5 py-2 text-sm whitespace-nowrap shadow-card sm:text-base"
      >
        {children}
      </m.p>
    </m.div>
  );
}
