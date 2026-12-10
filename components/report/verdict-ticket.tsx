import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { GO_SCORE, RISKY_SCORE } from "@/lib/verdict";
import { ScoreRing } from "./score-ring";
import { VERDICT_FILL } from "./verdict-badge";

const MEANINGS: Record<Verdict, string> = {
  GO: "Worth selling",
  RISKY: "Could work, with care",
  "NO-GO": "Skip this one",
};

type VerdictTicketProps = { verdict: Verdict; score: number; reason: string; scoreLabel?: string };

export function VerdictTicket({ verdict, score, reason, scoreLabel = "out of 100" }: VerdictTicketProps) {
  return (
    <section
      id="verdict"
      aria-label="Verdict"
      className={cn("@container ticket-shape animate-rise scroll-mt-20 p-5 sm:p-8", VERDICT_FILL[verdict])}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-lg font-bold">{MEANINGS[verdict]}</p>
          <p className="label-type mt-1 text-6xl whitespace-nowrap @xl:text-9xl">{verdict}</p>
        </div>
        <figure className="text-center text-sm @xl:pr-6">
          <ScoreRing score={score} className="size-22 @xl:size-40" />
          <figcaption className="mt-1">{scoreLabel}</figcaption>
        </figure>
      </div>
      <p className="mt-5 max-w-[60ch] text-lg leading-snug sm:text-xl">{reason}</p>
      <p className="mt-3 text-sm">
        {GO_SCORE} and up is GO. {RISKY_SCORE} to {GO_SCORE - 1} is RISKY. Lower is NO-GO.
      </p>
    </section>
  );
}
