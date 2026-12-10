import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export const VERDICT_TEXT: Record<Verdict, string> = { GO: "text-go", RISKY: "text-risky", "NO-GO": "text-nogo" };

type VerdictBadgeProps = { verdict: Verdict; score: number | null; className?: string };

export function VerdictBadge({ verdict, score, className }: VerdictBadgeProps) {
  return (
    <span className={cn("label-type text-2xl whitespace-nowrap", VERDICT_TEXT[verdict], className)}>
      {verdict} {score}
    </span>
  );
}
