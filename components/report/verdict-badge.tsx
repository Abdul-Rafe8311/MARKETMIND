import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const INK: Record<Verdict, string> = { GO: "text-go", RISKY: "text-risky", "NO-GO": "text-nogo" };

export function VerdictBadge({ verdict, score }: { verdict: Verdict; score: number | null }) {
  return (
    <span className={cn("label-type text-2xl whitespace-nowrap", INK[verdict])}>
      {verdict} {score}
    </span>
  );
}
