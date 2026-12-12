"use client";

import * as m from "framer-motion/m";
import type { Sample } from "@/lib/samples";
import { MarketStep, ReportStep, SearchStep, SellStep, VoiceStep } from "./app-demo-steps";

// What's on this screen comes from a real sample report.

/** How long each screen stays, in milliseconds. Together about twelve seconds. */
export const PHASE_MS = [3200, 2200, 2200, 2200, 2400];
export const LAST_PHASE = PHASE_MS.length - 1;

const SCREENS = [SearchStep, ReportStep, MarketStep, VoiceStep, SellStep];

/** One screen of the app at a time. The screens fade into each other. */
export function AppDemo({ sample, phase }: { sample: Sample; phase: number }) {
  const Screen = SCREENS[phase];
  return (
    <m.div
      key={phase}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-0 flex-1"
    >
      <Screen sample={sample} />
    </m.div>
  );
}
