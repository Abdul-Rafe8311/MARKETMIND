import { Check, Loader2, Minus, X } from "lucide-react";
import type { Scan, ScanName } from "@/lib/schemas/report";
import type { AgentName, StepRow, StepStatus } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

type Agent = { name: AgentName; title: string; working: string; failed: string };

const AGENTS: Agent[] = [
  { name: "search", title: "Search", working: "Scanning every marketplace", failed: "Couldn't search for sellers" },
  { name: "competitors", title: "Competitors", working: "Comparing prices", failed: "Couldn't find competitors" },
  { name: "reviews", title: "Reviews", working: "Reading what buyers say", failed: "No reviews, carrying on without them" },
  { name: "strategist", title: "Strategist", working: "Deciding the verdict", failed: "Couldn't reach a verdict" },
];

const SCAN_LABELS: Partial<Record<ScanName, string>> = { Shopify: "Shopify stores", Other: "Other stores" };

/** The show while a report runs: what each agent is doing, and each marketplace as it answers. */
export function LiveScan({ steps, scans, seconds }: { steps: StepRow[]; scans: Scan[]; seconds: number }) {
  const statusOf = (agent: Agent): StepStatus => steps.find((step) => step.agent === agent.name)?.status ?? "pending";
  const finished = AGENTS.filter((agent) => ["done", "failed"].includes(statusOf(agent))).length;
  const current = AGENTS[Math.min(finished, AGENTS.length - 1)];

  return (
    <section className="ticket-shape bg-panel p-5 text-on-panel sm:p-8">
      <p className="flex justify-between gap-4 text-sm">
        <span>
          Step {Math.min(finished + 1, AGENTS.length)} of {AGENTS.length}
        </span>
        <span aria-hidden className="tabular-nums">
          {formatClock(seconds)}
        </span>
      </p>
      <p key={current.name} role="status" className="label-type mt-2 animate-rise text-4xl text-balance sm:text-5xl">
        {current.working}
      </p>
      <p className="mt-3 text-sm text-on-panel/80">Usually takes about a minute. You can leave and come back.</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ol>
          {AGENTS.map((agent) => (
            <AgentRow
              key={agent.name}
              agent={agent}
              status={statusOf(agent)}
              summary={steps.find((step) => step.agent === agent.name)?.summary ?? null}
            />
          ))}
        </ol>
        <Marketplaces scans={scans} />
      </div>
    </section>
  );
}

const STEP_ICONS = {
  pending: { Icon: Minus, label: "Waiting", style: "bg-on-panel/10 text-on-panel/70" },
  running: { Icon: Loader2, label: "Working", style: "bg-ticket text-on-ticket" },
  done: { Icon: Check, label: "Done", style: "bg-ticket text-on-ticket animate-pop" },
  failed: { Icon: X, label: "Failed", style: "bg-nogo-fill text-on-nogo animate-pop" },
};

function AgentRow({ agent, status, summary }: { agent: Agent; status: StepStatus; summary: string | null }) {
  const { Icon, label, style } = STEP_ICONS[status];
  const isOver = status === "done" || status === "failed";
  return (
    <li className="group relative flex min-h-16 gap-4 pb-4">
      <span aria-hidden className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-on-panel/20 group-last:hidden">
        <span
          className={cn("block h-full origin-top bg-ticket transition-transform duration-700", isOver ? "scale-y-100" : "scale-y-0")}
        />
      </span>
      <span key={status} className={cn("grid size-9 shrink-0 place-items-center", style)}>
        <Icon aria-label={label} className={cn("size-5", status === "running" && "animate-spin")} />
      </span>
      <span className={cn("leading-tight transition-opacity", status === "pending" && "opacity-70")}>
        <span className="block font-bold">{agent.title}</span>
        <span className="text-sm">{describeStep(agent, status, summary)}</span>
      </span>
    </li>
  );
}

function describeStep(agent: Agent, status: StepStatus, summary: string | null): string {
  if (status === "pending") return "Up next";
  if (status === "running") return agent.working;
  if (status === "failed") return agent.failed;
  return summary ?? "Done";
}

function Marketplaces({ scans }: { scans: Scan[] }) {
  if (scans.length === 0) return <p className="text-on-panel/80">Working out what your product is.</p>;
  const left = scans.filter((scan) => scan.status === "scanning").length;
  return (
    <div>
      <h2 className="font-bold">
        {left > 0 ? `${scans.length - left} of ${scans.length} marketplaces scanned` : "Marketplaces scanned"}
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {scans.map((scan, index) => (
          <MarketplaceTag key={scan.name} scan={scan} index={index} />
        ))}
      </ul>
    </div>
  );
}

const TAG_STYLES: Record<Scan["status"], string> = {
  scanning: "bg-on-panel/10",
  found: "bg-ticket text-on-ticket animate-pop",
  empty: "bg-on-panel/20 animate-pop",
  unavailable: "bg-on-panel/20 animate-pop",
  failed: "bg-on-panel/20 animate-pop",
};

function MarketplaceTag({ scan, index }: { scan: Scan; index: number }) {
  const isScanning = scan.status === "scanning";
  return (
    <li
      key={scan.status}
      className={cn("ticket-shape relative min-h-16 overflow-hidden py-2.5 pr-6 pl-3 leading-tight", TAG_STYLES[scan.status])}
    >
      {isScanning && (
        <span
          aria-hidden
          style={{ animationDelay: `${index * -180}ms` }}
          className="absolute inset-y-0 left-0 w-full animate-scan border-l-2 border-ticket"
        />
      )}
      <span className="flex items-center gap-1.5 font-bold">
        {SCAN_LABELS[scan.name] ?? scan.name}
        {scan.status === "found" && <Check aria-hidden className="size-4 shrink-0" strokeWidth={3} />}
      </span>
      <span className="text-sm">{describeScan(scan)}</span>
    </li>
  );
}

function describeScan({ status, count }: Scan): string {
  if (status === "scanning") return "Scanning";
  if (status === "found") return `${count} found`;
  if (status === "empty") return "None found";
  return status === "unavailable" ? "Unavailable" : "No answer";
}

function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
