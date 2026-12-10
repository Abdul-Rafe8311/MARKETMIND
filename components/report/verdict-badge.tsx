import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export const VERDICT_TEXT: Record<Verdict, string> = { GO: "text-go", RISKY: "text-risky", "NO-GO": "text-nogo" };

export const VERDICT_FILL: Record<Verdict, string> = {
  GO: "bg-go-fill text-on-go",
  RISKY: "bg-risky-fill text-on-risky",
  "NO-GO": "bg-nogo-fill text-on-nogo",
};

type VerdictBadgeProps = { verdict: Verdict; score: number | null; className?: string };

export function VerdictBadge({ verdict, score, className }: VerdictBadgeProps) {
  return (
    <span className={cn("label-type text-2xl whitespace-nowrap", VERDICT_TEXT[verdict], className)}>
      {verdict} {score}
    </span>
  );
}

/** A verdict as a filled tag, for dark or busy backgrounds. */
export function VerdictTag({ verdict, className }: { verdict: Verdict; className?: string }) {
  return (
    <span className={cn("tag-shape label-type inline-block py-1.5 pr-4 pl-2.5 text-xl whitespace-nowrap", VERDICT_FILL[verdict], className)}>
      {verdict}
    </span>
  );
}
