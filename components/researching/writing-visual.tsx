"use client";

import { Frown, Megaphone, Smile, type LucideIcon } from "lucide-react";
import { draftText, type Workflow } from "@/lib/workflow";
import { cn, formatPrice } from "@/lib/utils";
import { Well } from "./agent-panel";
import { useTyped } from "./use-typed";

export function WritingVisual({ workflow }: { workflow: Workflow }) {
  const { reviews, strategyWritten, stages } = workflow;
  const started = stages.writing.state !== "pending";
  const text = started ? draftText(workflow, (value) => formatPrice(value, workflow.market.currency)) : "";
  const typed = useTyped(text);
  return (
    <>
      <Well title="Report draft" className="min-h-48 flex-1">
        <p className="sr-only">{text}</p>
        <p aria-hidden className="text-[0.95rem] leading-relaxed">
          {started ? typed : <span className="text-muted">Starts once the market is mapped.</span>}
          {started && <span className="ml-0.5 inline-block h-[1.1em] w-0.5 animate-blink bg-agent align-text-bottom" />}
        </p>
      </Well>
      <ul className="grid grid-cols-3 gap-2">
        <Part Icon={Frown} label="Complaints" value={reviews.complaints} ready={reviews.complaints !== undefined} />
        <Part Icon={Smile} label="Praise" value={reviews.praises} ready={reviews.praises !== undefined} />
        <Part Icon={Megaphone} label="Hooks" ready={strategyWritten} />
      </ul>
    </>
  );
}

type PartProps = { Icon: LucideIcon; label: string; value?: number; ready: boolean };

/** A section of the report, lit once it's written. */
function Part({ Icon, label, value, ready }: PartProps) {
  return (
    <li
      className={cn(
        "rounded-2xl border px-1 py-2 text-center text-xs transition-colors duration-500",
        ready ? "border-agent/60 bg-agent/15" : "border-ink/10 bg-paper/45 text-muted",
      )}
    >
      <Icon aria-hidden className={cn("mx-auto mb-1 size-5", ready && "text-agent")} />
      {value} {label}
      <span className="sr-only">: {ready ? "ready" : "not ready"}</span>
    </li>
  );
}
