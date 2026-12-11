import { Badge } from "@/components/ui/badge";
import { CARD } from "@/components/ui/card";
import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { GO_SCORE, RISKY_SCORE } from "@/lib/verdict";
import { ScoreRing } from "./score-ring";
import { VERDICT_TEXT, VERDICT_TONE } from "./verdict-badge";

const MEANINGS: Record<Verdict, string> = {
  GO: "Worth selling",
  RISKY: "Could work, with care",
  "NO-GO": "Skip this one",
};

type VerdictCardProps = { verdict: Verdict; score: number; reason: string; className?: string };

/** The answer. Its colour is on the ring and the word, and nowhere else. */
export function VerdictCard({ verdict, score, reason, className }: VerdictCardProps) {
  return (
    <div className={cn(CARD, "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-5 sm:gap-x-12 sm:p-10", className)}>
      <ScoreRing score={score} className={cn("size-24 min-[400px]:size-28 sm:row-span-2 sm:size-52", VERDICT_TEXT[verdict])} />
      <div className="sm:self-end">
        <Badge tone={VERDICT_TONE[verdict]}>{MEANINGS[verdict]}</Badge>
        <p className={cn("type-display mt-3 text-6xl whitespace-nowrap sm:text-9xl", VERDICT_TEXT[verdict])}>{verdict}</p>
      </div>
      <div className="col-span-2 sm:col-span-1 sm:self-start">
        <p className="type-lead max-w-[56ch]">{reason}</p>
        <p className="mt-3 text-sm text-muted">
          Scored out of 100. {GO_SCORE} and up is GO, {RISKY_SCORE} to {GO_SCORE - 1} is RISKY, lower is NO-GO.
        </p>
      </div>
    </div>
  );
}
