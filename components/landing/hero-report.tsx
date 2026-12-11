"use client";

import { useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";
import Image from "next/image";
import { useRef } from "react";

/** Our own report page in a browser window, rising as it's scrolled to. */
export function HeroReport() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.2"] });
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1]);

  return (
    <div ref={ref} className="[perspective:1600px]">
      <m.div
        style={{ y, rotateX, scale }}
        className="origin-top overflow-hidden rounded-xl border border-ink/20 bg-panel shadow-[0_-10px_120px_-20px] shadow-ticket/60 will-change-transform motion-reduce:transform-none! sm:rounded-2xl"
      >
        <div aria-hidden className="flex h-9 items-center gap-2 border-b border-ink/10 px-4 sm:h-11">
          <span className="size-2.5 rounded-full bg-nogo sm:size-3" />
          <span className="size-2.5 rounded-full bg-risky sm:size-3" />
          <span className="size-2.5 rounded-full bg-go sm:size-3" />
        </div>
        <Image
          src="/hero-report.webp"
          alt="A MarketMind report on an ice roller: GO, with a score of 75 out of 100"
          width={1600}
          height={883}
          sizes="(min-width: 1150px) 1100px, 94vw"
          className="h-auto w-full"
        />
      </m.div>
    </div>
  );
}
