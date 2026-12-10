import type { Scan, ScanName } from "./schemas/report";
import type { StepRow, StepStatus } from "./supabase/types";
import { pluralise } from "./utils";

export type CardId = "google" | "amazon" | "tiktok" | "reviews";
export type CardState = "waiting" | "working" | "done" | "failed";

/** One agent on the live research screen. `done` of `total` are pieces of work the server has reported finished. */
export type AgentCard = { id: CardId; state: CardState; message: string; done: number; total: number; scans: Scan[] };

export type ResearchProgress = {
  cards: AgentCard[];
  verdict: StepStatus;
  done: number;
  total: number;
};

type Step = Pick<StepRow, "agent" | "status" | "summary">;

const GOOGLE: ScanName[] = ["Walmart", "eBay", "Target", "Etsy", "Shopify", "Other"];
const AMAZON: ScanName[] = ["Amazon", "AliExpress"];
const TIKTOK: ScanName[] = ["TikTok"];

/** Turns what the server has saved so far into what to show. Nothing is guessed from the clock. */
export function readProgress(steps: Step[], scans: Scan[]): ResearchProgress {
  const step = (agent: Step["agent"]) => steps.find((row) => row.agent === agent);
  const searching = step("search")?.status === "running";
  const from = (names: ScanName[]) => scans.filter(({ name }) => names.includes(name));

  const cards = [
    googleCard(from(GOOGLE), searching),
    amazonCard(from(AMAZON), step("competitors"), searching),
    tiktokCard(from(TIKTOK), searching),
    reviewsCard(step("reviews")),
  ];
  const verdict = step("strategist")?.status ?? "pending";
  const sum = (key: "done" | "total") => cards.reduce((total, card) => total + card[key], 0);
  return { cards, verdict, done: sum("done") + (isOver(verdict) ? 1 : 0), total: sum("total") + 1 };
}

function googleCard(scans: Scan[], searching: boolean): AgentCard {
  const left = scans.filter(isScanning);
  const answered = scans.filter(hasAnswer);
  const found = scans.reduce((total, scan) => total + scan.count, 0);
  const card = { id: "google" as const, scans, done: scans.length - left.length, total: scans.length || GOOGLE.length };

  if (scans.length === 0) return { ...card, ...beforeScans(searching) };
  if (left.length > 0) return { ...card, state: "working", message: "Scanning stores for sellers" };
  if (answered.length === 0) return { ...card, state: "failed", message: "No store answered" };
  return { ...card, state: "done", message: found > 0 ? `Found ${pluralise(found, "listing")}` : "No listings found" };
}

function amazonCard(scans: Scan[], competitors: Step | undefined, searching: boolean): AgentCard {
  const left = scans.filter(isScanning).length;
  const status = competitors?.status ?? "pending";
  const card = {
    id: "amazon" as const,
    scans,
    done: scans.length - left + (isOver(status) ? 1 : 0),
    total: (scans.length || 1) + 1,
  };

  if (status === "done") return { ...card, state: "done", message: competitors?.summary ?? "Prices compared" };
  if (status === "failed") return { ...card, state: "failed", message: "Couldn't compare competitors" };
  if (status === "running") return { ...card, state: "working", message: "Comparing competitors and prices" };
  if (scans.length === 0) return { ...card, ...beforeScans(searching) };
  if (left > 0) return { ...card, state: "working", message: "Searching Amazon" };
  return { ...card, state: "waiting", message: "Waiting for the other scans" };
}

function tiktokCard(scans: Scan[], searching: boolean): AgentCard {
  const card = { id: "tiktok" as const, scans, done: scans.filter((scan) => !isScanning(scan)).length, total: 1 };
  const scan = scans.at(0);

  if (!scan) return { ...card, ...beforeScans(searching) };
  if (isScanning(scan)) return { ...card, state: "working", message: "Checking views and trends" };
  if (!hasAnswer(scan)) return { ...card, state: "failed", message: "No answer, carrying on" };
  return { ...card, state: "done", message: scan.count > 0 ? `Found ${pluralise(scan.count, "video")}` : "No videos found" };
}

function reviewsCard(step: Step | undefined): AgentCard {
  const status = step?.status ?? "pending";
  const card = { id: "reviews" as const, scans: [], done: isOver(status) ? 1 : 0, total: 1 };

  if (status === "running") return { ...card, state: "working", message: "Reading Reddit and review sites" };
  if (status === "done") return { ...card, state: "done", message: step?.summary ?? "Reviews read" };
  if (status === "failed") return { ...card, state: "failed", message: "No reviews, carrying on" };
  return { ...card, state: "waiting", message: "Starts once prices are in" };
}

function beforeScans(searching: boolean): Pick<AgentCard, "state" | "message"> {
  return searching
    ? { state: "working", message: "Working out what it is" }
    : { state: "waiting", message: "Getting ready" };
}

const isScanning = ({ status }: Scan): boolean => status === "scanning";
const hasAnswer = ({ status }: Scan): boolean => status === "found" || status === "empty";
const isOver = (status: StepStatus): boolean => status === "done" || status === "failed";
