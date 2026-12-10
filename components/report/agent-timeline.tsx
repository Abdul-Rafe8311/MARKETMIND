import { Check, Loader2, Minus, X } from "lucide-react";
import type { AgentName, StepRow, StepStatus } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const AGENTS: { name: AgentName; waiting: string; working: string; failed: string }[] = [
  {
    name: "search",
    waiting: "Find who sells it",
    working: "Searching Google Shopping and online stores",
    failed: "Couldn't search for sellers",
  },
  {
    name: "competitors",
    waiting: "Compare competitors and prices",
    working: "Checking Amazon and Shopify stores. This is the slow part",
    failed: "Couldn't find competitors",
  },
  {
    name: "reviews",
    waiting: "Read customer reviews",
    working: "Reading Amazon and Reddit reviews",
    failed: "Couldn't read reviews, carrying on without them",
  },
  {
    name: "strategist",
    waiting: "Decide if it's worth selling",
    working: "Weighing the evidence",
    failed: "Couldn't reach a verdict",
  },
];

export function AgentTimeline({ steps }: { steps: StepRow[] }) {
  return (
    <ol aria-live="polite" className="divide-y divide-line border-y border-line">
      {AGENTS.map((agent) => {
        const step = steps.find((row) => row.agent === agent.name);
        const status = step?.status ?? "pending";
        return (
          <li key={agent.name} className="flex items-center gap-4 py-3.5">
            <StatusIcon status={status} />
            <span className={cn(status === "pending" && "text-muted", status === "running" && "font-semibold")}>
              {describe(agent, status, step?.summary)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function describe(agent: (typeof AGENTS)[number], status: StepStatus, summary?: string | null): string {
  if (status === "pending") return agent.waiting;
  if (status === "running") return agent.working;
  if (status === "failed") return agent.failed;
  return summary ?? agent.waiting;
}

const ICONS = {
  pending: { Icon: Minus, label: "Waiting", style: "bg-shelf text-muted" },
  running: { Icon: Loader2, label: "Working", style: "bg-ticket text-ink" },
  done: { Icon: Check, label: "Done", style: "bg-ink text-paper" },
  failed: { Icon: X, label: "Failed", style: "bg-nogo text-paper" },
};

function StatusIcon({ status }: { status: StepStatus }) {
  const { Icon, label, style } = ICONS[status];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center", style)}>
      <Icon aria-label={label} className={cn("size-5", status === "running" && "animate-spin")} />
    </span>
  );
}
