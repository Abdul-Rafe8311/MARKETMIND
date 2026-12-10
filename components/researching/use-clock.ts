"use client";

import { useEffect, useState } from "react";

/** The time, every second. Null on the server, whose clock and time zone aren't the visitor's. */
export function useClock(ticking: boolean): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    if (!ticking) return;
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ticking]);
  return now;
}
