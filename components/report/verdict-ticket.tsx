import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { GO_SCORE, RISKY_SCORE } from "@/lib/verdict";
import { ScoreRing } from "./score-ring";

const VERDICTS: Record<Verdict, { fill: string; meaning: string }> = {
  GO: { fill: "bg-go text-paper", meaning: "Worth selling" },
  RISKY: { fill: "bg-amber text-ink", meaning: "Could work, with care" },
  "NO-GO": { fill: "bg-nogo text-paper", meaning: "Skip this one" },
};

type VerdictTicketProps = { verdict: Verdict; score: number; reason: string };

export function VerdictTicket({ verdict, score, reason }: VerdictTicketProps) {
  const { fill, meaning } = VERDICTS[verdict];
  return (
    <section
      id="verdict"
      aria-label="Verdict"
      className={cn("ticket-shape animate-rise scroll-mt-20 p-5 sm:p-8", fill)}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-lg font-bold">{meaning}</p>
          <p className="label-type mt-1 text-6xl whitespace-nowrap sm:text-9xl">{verdict}</p>
        </div>
        <figure className="text-center text-sm sm:pr-6">
          <ScoreRing score={score} className="size-22 sm:size-40" />
          <figcaption className="mt-1">out of 100</figcaption>
        </figure>
      </div>
      <p className="mt-5 max-w-[60ch] text-lg leading-snug sm:text-xl">{reason}</p>
      <p className="mt-3 text-sm">
        {GO_SCORE} and up is GO. {RISKY_SCORE} to {GO_SCORE - 1} is RISKY. Lower is NO-GO.
      </p>
    </section>
  );
}
