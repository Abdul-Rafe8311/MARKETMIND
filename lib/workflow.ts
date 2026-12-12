import type { z } from "zod";
import {
  competitorsProgressSchema,
  reviewsProgressSchema,
  searchProgressSchema,
  type CompetitorsProgress,
  type ReviewsProgress,
  type SearchProgress,
} from "./schemas/progress";
import type { AgentName, ReportStatus, StepRow, StepStatus } from "./supabase/types";
import { pluralise } from "./utils";

export type StageId = "research" | "analysis" | "writing" | "decision";
export type StageState = "pending" | "running" | "completed" | "failed";

/** `done` of `total` are pieces of work the server has reported finished. */
export type Stage = { id: StageId; state: StageState; task: string; done: number; total: number };

export type Check = { label: string; done: boolean };

export type Workflow = {
  stages: Record<StageId, Stage>;
  /** From 0 to 1. */
  share: number;
  activity: string;
  search: SearchProgress;
  market: CompetitorsProgress;
  reviews: ReviewsProgress;
  checks: Check[];
  /** The strategist writes the launch price, angle and hooks along with its verdict. */
  strategyWritten: boolean;
};

export type WorkflowStep = Pick<StepRow, "agent" | "status" | "output">;

export const STAGE_IDS: StageId[] = ["research", "analysis", "writing", "decision"];

// Before the first scan is saved, a guess at how many there will be.
const USUAL_SCANS = 8;

type Work = Pick<Stage, "state" | "task"> & { done: number; total: number };

/** Turns what the server has saved so far into the four stages on screen. Nothing is guessed from the clock. */
export function readWorkflow(steps: WorkflowStep[], report: ReportStatus): Workflow {
  const statusOf = (agent: AgentName): StepStatus => steps.find((step) => step.agent === agent)?.status ?? "pending";
  const outputOf = (agent: AgentName) => steps.find((step) => step.agent === agent)?.output;

  const search = read(searchProgressSchema, outputOf("search"), { scans: [] });
  const market = read(competitorsProgressSchema, outputOf("competitors"), { competitors: [], currency: "USD" });
  const reviews = read(reviewsProgressSchema, outputOf("reviews"), {});
  const strategyWritten = statusOf("strategist") === "done";
  const checks: Check[] = [
    { label: "Market measured", done: statusOf("competitors") === "done" },
    { label: "Customers heard", done: isOver(statusOf("reviews")) && statusOf("competitors") === "done" },
    { label: "Verdict reached", done: strategyWritten },
    { label: "Report saved", done: report === "done" },
  ];

  const work: Record<StageId, Work> = {
    research: researchWork(statusOf("search"), search),
    analysis: analysisWork(statusOf("competitors"), market),
    writing: writingWork(statusOf("reviews"), statusOf("strategist"), reviews),
    decision: decisionWork(statusOf("strategist"), report, checks),
  };
  stopAfterFailure(work, statusOf);

  const stages = Object.fromEntries(STAGE_IDS.map((id) => [id, { id, ...work[id] }])) as Record<StageId, Stage>;
  const share = STAGE_IDS.reduce((sum, id) => sum + stages[id].done / stages[id].total, 0) / STAGE_IDS.length;
  return { stages, share: report === "done" ? 1 : share, activity: describe(stages, report), search, market, reviews, checks, strategyWritten };
}

function read<T>(schema: z.ZodType<T>, output: unknown, fallback: T): T {
  return schema.safeParse(output).data ?? fallback;
}

function researchWork(status: StepStatus, { product, scans }: SearchProgress): Work {
  const total = 1 + (scans.length || USUAL_SCANS);
  if (status === "done") return { state: "completed", task: "Sources scanned", done: total, total };
  const done = (product ? 1 : 0) + scans.filter((scan) => scan.status !== "scanning").length;
  if (status === "failed") return { state: "failed", task: "Search stopped", done, total };
  if (status === "pending") return { state: "pending", task: "Getting ready", done, total };
  return { state: "running", task: product ? "Scanning sources" : "Identifying product", done, total };
}

function analysisWork(status: StepStatus, { candidates }: CompetitorsProgress): Work {
  const done = candidates === undefined ? 0 : 1;
  if (status === "done") return { state: "completed", task: "Market mapped", done: 2, total: 2 };
  if (status === "failed") return { state: "failed", task: "No rivals found", done, total: 2 };
  if (status === "pending") return { state: "pending", task: "Waiting for sources", done, total: 2 };
  return { state: "running", task: "Comparing rivals", done, total: 2 };
}

/** Covers the reviews, then the strategy, which the strategist writes while it decides. */
function writingWork(status: StepStatus, strategist: StepStatus, { pages }: ReviewsProgress): Work {
  const total = 3;
  if (status === "pending") return { state: "pending", task: "Waiting for analysis", done: 0, total };
  if (status === "running") {
    return pages === undefined
      ? { state: "running", task: "Reading reviews", done: 0, total }
      : { state: "running", task: "Summing up reviews", done: 1, total };
  }
  const written = strategist === "done";
  const done = written ? 3 : 2;
  // Reviews are optional: the report goes on without them.
  if (status === "failed") return { state: "failed", task: "Reviews unavailable", done, total };
  return written
    ? { state: "completed", task: "Report drafted", done, total }
    : { state: "running", task: "Drafting strategy", done, total };
}

function decisionWork(status: StepStatus, report: ReportStatus, checks: Check[]): Work {
  const progress = { done: checks.filter((check) => check.done).length, total: checks.length };
  if (report === "done") return { state: "completed", task: "Verdict ready", ...progress };
  if (status === "failed") return { state: "failed", task: "No verdict", ...progress };
  if (status === "pending") return { state: "pending", task: "Waiting for evidence", ...progress };
  return { state: "running", task: status === "done" ? "Saving report" : "Weighing evidence", ...progress };
}

/** When a report fails, the database fails every unfinished step. Only the first really failed: the rest never ran. */
function stopAfterFailure(work: Record<StageId, Work>, statusOf: (agent: AgentName) => StepStatus): void {
  const broken = statusOf("search") === "failed" ? 0 : statusOf("competitors") === "failed" ? 1 : null;
  if (broken === null) return;
  for (const id of STAGE_IDS.slice(broken + 1)) work[id] = { ...work[id], state: "pending", task: "Not started" };
}

const ACTIVITY: Record<StageId, string> = {
  research: "Research Agent is searching the market",
  analysis: "Analysis Agent is comparing rivals and prices",
  writing: "Writing Agent is reading what customers say",
  decision: "Decision Agent is weighing the evidence",
};

function describe(stages: Record<StageId, Stage>, report: ReportStatus): string {
  if (report === "done") return "All four agents agree on a verdict";
  if (report === "failed") return "This research didn't finish";
  const working = STAGE_IDS.filter((id) => stages[id].state === "running").at(-1);
  return working ? ACTIVITY[working] : "Handing over to the next agent";
}

/** How many sellers' listings the scans have turned up. TikTok's are videos, and AliExpress's are suppliers. */
export function countListings({ scans }: SearchProgress): number {
  return scans.filter(({ name }) => name !== "TikTok" && name !== "AliExpress").reduce((sum, { count }) => sum + count, 0);
}

/** What the Writing Agent knows so far, as it would put it. */
export function draftText({ search, market: { market }, reviews, strategyWritten }: Workflow, formatPrice: (value: number) => string): string {
  const { pages, complaints, praises } = reviews;
  return [
    search.product && `Report on ${search.product}.`,
    market &&
      `${pluralise(market.competitorCount, "rival")} on sale, from ${formatPrice(market.minPrice)} to ${formatPrice(market.maxPrice)}. Most charge about ${formatPrice(market.medianPrice)}.`,
    pages !== undefined && `Read ${pluralise(pages, "page")} of customer feedback.`,
    complaints !== undefined && `Customers made ${pluralise(complaints, "complaint")} and gave ${pluralise(praises ?? 0, "praise")}.`,
    strategyWritten && "Launch price, selling angle and marketing hooks are written.",
  ]
    .filter(Boolean)
    .join(" ");
}

const isOver = (status: StepStatus): boolean => status === "done" || status === "failed";
