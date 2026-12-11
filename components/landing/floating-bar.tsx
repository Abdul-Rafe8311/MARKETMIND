"use client";

import { useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const LIFT_AT = 8;

/** Clear at the top of the page, and glass once it scrolls. */
export function FloatingBar({ children }: { children: ReactNode }) {
  const [lifted, setLifted] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setLifted(y > LIFT_AT));
  // A reload can start part-way down the page.
  useEffect(() => setLifted(window.scrollY > LIFT_AT), []);

  return (
    <header className="sticky top-3 z-30 mx-auto mt-3 h-15 max-w-[1272px] px-3">
      <div
        className={cn(
          "relative grid h-full grid-cols-[auto_1fr] items-center gap-2 rounded-full border px-3 transition-[background-color,border-color,box-shadow] duration-300 sm:px-4 md:grid-cols-[1fr_auto_1fr]",
          lifted ? "border-ink/15 bg-paper/85 shadow-[0_12px_32px_-8px] shadow-ticket/40 backdrop-blur-xl" : "border-transparent",
        )}
      >
        {children}
      </div>
    </header>
  );
}
