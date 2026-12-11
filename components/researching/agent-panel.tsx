import { ChartPie, Check, PenLine, Scale, ScanSearch, X, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode, Ref } from "react";
import type { Stage, StageId, StageState } from "@/lib/workflow";
import { cn } from "@/lib/utils";

type Look = { name: string; working: string; Icon: LucideIcon };

const LOOKS: Record<StageId, Look> = {
  research: { name: "Research agent", working: "Active", Icon: ScanSearch },
  analysis: { name: "Analysis agent", working: "Processing", Icon: ChartPie },
  writing: { name: "Writing agent", working: "Composing", Icon: PenLine },
  decision: { name: "Decision agent", working: "Finalizing", Icon: Scale },
};

const STATUS: Record<Exclude<StageState, "running">, string> = { pending: "Waiting", completed: "Completed", failed: "Failed" };

export const agentColour = (id: StageId) => ({ "--agent": `var(--agent-${id})` }) as CSSProperties;

type AgentPanelProps = { stage: Stage; ref?: Ref<HTMLElement>; children: ReactNode };

/** One agent's glowing panel: who it is, how far along, and what it's working on. */
export function AgentPanel({ stage, ref, children }: AgentPanelProps) {
  const { id, state } = stage;
  const { name, working, Icon } = LOOKS[id];
  const status = state === "running" ? working : STATUS[state];
  return (
    <section ref={ref} aria-label={`${name}: ${status}`} style={agentColour(id)} className="relative">
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 rounded-2xl transition-opacity duration-700",
          state !== "failed" && "agent-halo",
          state === "pending" && "opacity-15",
          state === "running" && "animate-breathe",
          state === "completed" && "opacity-60",
        )}
      />
      <div
        className={cn(
          "agent-glass relative flex h-full flex-col rounded-2xl border p-3.5 transition-colors duration-700",
          state === "pending" ? "border-agent/35" : state === "failed" ? "border-nogo" : "border-agent",
        )}
      >
        <header className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-agent/50 bg-agent/15 text-agent">
            <Icon aria-hidden className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[0.8rem] leading-tight font-bold uppercase">{name}</h3>
            <p className={cn("text-sm", state === "failed" ? "text-nogo" : "text-agent")}>{status}</p>
          </div>
          <StateMark state={state} />
        </header>
        <TaskBar stage={stage} />
        <div className={cn("mt-3 flex flex-1 flex-col gap-3 transition-opacity duration-700", state === "pending" && "opacity-55")}>
          {children}
        </div>
      </div>
    </section>
  );
}

function StateMark({ state }: { state: StageState }) {
  if (state === "completed") {
    return (
      <span className="grid size-7 animate-pop place-items-center rounded-full bg-agent text-panel">
        <Check aria-hidden strokeWidth={3} className="size-4" />
      </span>
    );
  }
  if (state === "failed") return <X aria-hidden className="size-6 text-nogo" />;
  return (
    <span aria-hidden className="flex gap-1">
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          style={{ animationDelay: `${dot * 200}ms` }}
          className={cn("size-1.5 rounded-full bg-muted", state === "running" && "animate-pulse bg-agent")}
        />
      ))}
    </span>
  );
}

function TaskBar({ stage: { task, done, total } }: { stage: Stage }) {
  const percent = Math.round((done / total) * 100);
  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-ink/10 bg-ink/5">
      <p className="flex justify-between gap-2 px-3 pt-2 pb-1.5 text-sm">
        <span className="truncate">{task}</span>
        <span className="text-muted tabular-nums">{percent}%</span>
      </p>
      <div role="progressbar" aria-label={task} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-1.5 bg-ink/10">
        <div
          style={{ width: `${percent}%` }}
          className="h-full rounded-r-full bg-agent shadow-[0_0_12px_var(--agent)] transition-[width] duration-700 ease-out"
        />
      </div>
    </div>
  );
}

/** A darker box inside a panel. */
export function Well({ title, aside, className, children }: { title?: string; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-lg border border-ink/10 bg-paper/45 p-3", className)}>
      {title && (
        <p className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">
          {title}
          <span className="font-normal text-muted">{aside}</span>
        </p>
      )}
      {children}
    </div>
  );
}
