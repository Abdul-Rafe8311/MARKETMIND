import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Verdict } from "@/lib/supabase/types";

export const VERDICT_TEXT: Record<Verdict, string> = { GO: "text-go", RISKY: "text-risky", "NO-GO": "text-nogo" };

export const VERDICT_FILL: Record<Verdict, string> = {
  GO: "bg-go-fill text-on-go",
  RISKY: "bg-risky-fill text-on-risky",
  "NO-GO": "bg-nogo-fill text-on-nogo",
};

export const VERDICT_TONE: Record<Verdict, BadgeTone> = { GO: "go", RISKY: "risky", "NO-GO": "nogo" };

type VerdictBadgeProps = { verdict: Verdict; score: number | null };

export function VerdictBadge({ verdict, score }: VerdictBadgeProps) {
  return (
    <Badge tone={VERDICT_TONE[verdict]}>
      {verdict} {score}
    </Badge>
  );
}
