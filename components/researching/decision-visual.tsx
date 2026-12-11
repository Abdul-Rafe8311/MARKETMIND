import { Check } from "lucide-react";
import { VERDICT_FILL, VERDICT_TEXT } from "@/components/report/verdict-badge";
import { VERDICTS } from "@/lib/schemas/report";
import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import type { Workflow } from "@/lib/workflow";
import { Well } from "./agent-panel";
import type { Outcome } from "./use-live-task";

export function DecisionVisual({ workflow: { checks, stages }, outcome }: { workflow: Workflow; outcome: Outcome }) {
  const deciding = stages.decision.state === "running";
  return (
    <>
      <Well title="Checklist">
        <ul className="space-y-2.5">
          {checks.map(({ label, done }) => (
            <li key={label} className="flex items-center gap-2.5 text-sm">
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded border transition-colors duration-500",
                  done ? "border-go bg-go/20 text-go" : "border-ink/25",
                )}
              >
                {done && <Check aria-hidden strokeWidth={3} className="size-3.5 animate-pop" />}
              </span>
              <span className={cn(!done && "text-muted")}>{label}</span>
              <span className="sr-only">{done ? "Done" : "Not done"}</span>
            </li>
          ))}
        </ul>
      </Well>
      <Well title="Final choice" aside={deciding ? "Weighing it up" : ""} className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col justify-center gap-2">
          {VERDICTS.map((verdict, index) => (
            <Choice key={verdict} verdict={verdict} index={index} deciding={deciding} outcome={outcome} />
          ))}
        </ul>
      </Well>
    </>
  );
}

type ChoiceProps = { verdict: Verdict; index: number; deciding: boolean; outcome: Outcome };

function Choice({ verdict, index, deciding, outcome }: ChoiceProps) {
  const decided = outcome.status === "done";
  const chosen = decided && outcome.verdict === verdict;
  return (
    <li
      style={{ animationDelay: `${index * 250}ms` }}
      className={cn(
        "flex min-h-11 items-center justify-between rounded-2xl border px-3 transition duration-700",
        chosen ? cn(VERDICT_FILL[verdict], "scale-[1.03] border-transparent") : cn("border-ink/10 bg-ink/5", VERDICT_TEXT[verdict]),
        decided && !chosen && "opacity-30",
        deciding && "animate-pulse",
      )}
    >
      <span className="type-display text-xl">{verdict}</span>
      {chosen && <span className="type-display text-xl">{outcome.score}</span>}
    </li>
  );
}
