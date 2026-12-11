"use client";

import Link from "next/link";
import { Thumbnail } from "@/components/report/thumbnail";
import { Button } from "@/components/ui/button";
import { productTitle } from "@/lib/report-title";
import type { Task } from "@/lib/tasks";
import { cn, formatSeconds } from "@/lib/utils";
import { readWorkflow, STAGE_IDS, type StageState, type Workflow } from "@/lib/workflow";
import { AgentBoard } from "./agent-board";
import { agentColour } from "./agent-panel";
import { FailedTask } from "./failed-task";
import { useClock } from "./use-clock";
import { useLiveTask, type Outcome } from "./use-live-task";
import { VerdictFinale } from "./verdict-finale";

type ResearchTaskProps = { task: Task; usualSeconds: number | null; open: boolean };

/** One product being researched: the full show when open, or a summary that opens it. */
export function ResearchTask({ task, usualSeconds, open }: ResearchTaskProps) {
  const { steps, outcome } = useLiveTask(task.id, task.steps);
  const workflow = readWorkflow(steps, outcome.status);
  const title = workflow.search.product ? productTitle(workflow.search.product) : task.title;

  if (outcome.status === "failed" && !open) return <FailedTask title={title} query={task.query} />;
  return (
    <article>
      <div className="rounded-3xl border border-line bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <Thumbnail src={workflow.search.image} />
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="line-clamp-2 text-xl leading-tight font-semibold break-words">{title}</h2>
            <Timing startedAt={task.startedAt} usualSeconds={usualSeconds} running={outcome.status === "running"} />
          </div>
          {!open && <TaskLink taskId={task.id} outcome={outcome} />}
        </div>
        <Progress workflow={workflow} />
        {!open && <StageDots workflow={workflow} />}
      </div>
      {open && (
        <>
          <AgentBoard workflow={workflow} outcome={outcome} />
          {outcome.status === "done" && <VerdictFinale reportId={task.id} outcome={outcome} />}
          {outcome.status === "failed" && <FailedTask title={title} query={task.query} />}
        </>
      )}
    </article>
  );
}

function TaskLink({ taskId, outcome }: { taskId: string; outcome: Outcome }) {
  const done = outcome.status === "done";
  return (
    <Button asChild variant={done ? "default" : "outline"}>
      <Link href={done ? `/report/${taskId}` : `/researching?task=${taskId}`}>{done ? "View full report" : "Watch live"}</Link>
    </Button>
  );
}

type TimingProps = { startedAt: string; usualSeconds: number | null; running: boolean };

function Timing({ startedAt, usualSeconds, running }: TimingProps) {
  const now = useClock(running);
  if (now === null) return <p className="mt-1 text-sm">&nbsp;</p>;
  const started = new Date(startedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const elapsed = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000));
  return (
    <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted tabular-nums">
      <span>Started at {started}</span>
      {running && <span>{formatSeconds(elapsed)} so far</span>}
      {running && usualSeconds !== null && <span>{timeLeft(usualSeconds - elapsed)}</span>}
    </p>
  );
}

/** Going by how long this person's last reports took. */
function timeLeft(seconds: number): string {
  return seconds > 0 ? `About ${formatSeconds(Math.ceil(seconds))} left` : "Taking longer than your last reports";
}

function Progress({ workflow: { share, activity } }: { workflow: Workflow }) {
  const percent = Math.round(share * 100);
  return (
    <>
      <p className="mt-4 flex justify-between gap-4 text-sm">
        <span aria-live="polite">{activity}</span>
        <span className="font-semibold tabular-nums">{percent}%</span>
      </p>
      <div role="progressbar" aria-label="Overall progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
        <div style={{ width: `${percent}%` }} className="h-full rounded-full bg-linear-to-r from-flow-from to-flow-to transition-[width] duration-700 ease-out" />
      </div>
    </>
  );
}

const STATE_WORD: Record<StageState, string> = { pending: "waiting", running: "working", completed: "done", failed: "failed" };

function StageDots({ workflow: { stages } }: { workflow: Workflow }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {STAGE_IDS.map((id) => {
        const { state } = stages[id];
        return (
          <li key={id} style={agentColour(id)} className={cn("flex items-center gap-2", state === "pending" && "text-muted")}>
            <span
              aria-hidden
              className={cn(
                "size-2.5 rounded-full border-2",
                state === "failed" ? "border-nogo bg-nogo" : "border-agent",
                state === "completed" && "bg-agent",
                state === "running" && "animate-pulse bg-agent",
              )}
            />
            <span>
              <span className="capitalize">{id}</span> {STATE_WORD[state]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
