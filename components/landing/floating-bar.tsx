"use client";

import { useMotionValueEvent, useScroll } from "framer-motion";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A glass bar that stays near the top, and lifts off the page once it scrolls. */
export function FloatingBar({ children }: { children: ReactNode }) {
  const [lifted, setLifted] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setLifted(y > 8));

  return (
    <header className="sticky top-3 z-30 mx-auto mt-3 h-15 max-w-[1104px] px-3">
      <div className="relative flex h-full items-center justify-between gap-2 rounded-2xl border border-paper/70 bg-paper/75 px-2 backdrop-blur-xl sm:px-3">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 -z-10 rounded-2xl shadow-[0_12px_32px_-8px] shadow-panel/25 transition-opacity duration-300",
            lifted ? "opacity-100" : "opacity-0",
          )}
        />
        {children}
      </div>
    </header>
  );
}
