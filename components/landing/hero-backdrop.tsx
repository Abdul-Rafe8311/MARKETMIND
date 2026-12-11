"use client";

import { useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";

const PHOTO = "/hero-warehouse.webp";
const IDLE_TIMEOUT_MS = 2500;

// Only fetched once the page has settled. The shader draws a single still frame, so there's nothing to pause off screen.
const DitherShader = dynamic(() => import("@/components/ui/dither-shader").then((shader) => shader.DitherShader), { ssr: false });

type Duotone = { dark: string; light: string };

/** A warehouse in dithered dots, drifting slower than the page. The plain photo stays behind, in case the canvas fails. */
export function HeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const colours = useDuotone(ref);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1200], [0, 180]);

  return (
    <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden">
      <m.div style={{ y }} className="absolute inset-x-0 -top-10 h-[min(64rem,130svh)] mask-[linear-gradient(black_70%,transparent)] motion-reduce:transform-none!">
        <Image src={PHOTO} alt="" fill unoptimized priority className="object-cover opacity-60 saturate-50" />
        {colours && (
          <div className="absolute inset-0 animate-appear">
            <DitherShader src={PHOTO} gridSize={2} colorMode="duotone" primaryColor={colours.dark} secondaryColor={colours.light} threshold={0.1} contrast={1.25} brightness={-0.06} />
          </div>
        )}
      </m.div>
      <div className="absolute inset-0 bg-[radial-gradient(56rem_30rem_at_50%_21rem,color-mix(in_oklab,var(--paper)_92%,transparent),transparent)]" />
      <div className="absolute inset-0 bg-linear-to-b from-paper/70 via-paper/40 to-paper to-75%" />
    </div>
  );
}

/** The shader can't read CSS variables, so this does. Null until the browser has nothing better to do. */
function useDuotone(ref: RefObject<HTMLElement | null>): Duotone | null {
  const [colours, setColours] = useState<Duotone | null>(null);
  useEffect(() => {
    const start = () => {
      if (!ref.current) return;
      const style = getComputedStyle(ref.current);
      const read = (name: string) => style.getPropertyValue(name).trim();
      setColours({ dark: read("--paper"), light: read("--glow") });
    };
    // Safari has no requestIdleCallback.
    if (!window.requestIdleCallback) {
      const timer = setTimeout(start, IDLE_TIMEOUT_MS);
      return () => clearTimeout(timer);
    }
    const request = window.requestIdleCallback(start, { timeout: IDLE_TIMEOUT_MS });
    return () => window.cancelIdleCallback(request);
  }, [ref]);
  return colours;
}
