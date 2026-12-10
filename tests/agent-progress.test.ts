import { describe, expect, it } from "vitest";
import { readProgress } from "@/lib/agent-progress";
import type { Scan, ScanName } from "@/lib/schemas/report";
import type { AgentName, StepStatus } from "@/lib/supabase/types";

const step = (agent: AgentName, status: StepStatus, summary: string | null = null) => ({ agent, status, summary });
const scan = (name: ScanName, status: Scan["status"], count = 0): Scan => ({ name, status, count });

const stateOf = (progress: ReturnType<typeof readProgress>) =>
  Object.fromEntries(progress.cards.map(({ id, state }) => [id, state]));

describe("readProgress", () => {
  it("shows nothing finished before the server reports anything", () => {
    const progress = readProgress([], []);
    expect(progress.done).toBe(0);
    expect(stateOf(progress)).toEqual({ google: "waiting", amazon: "waiting", tiktok: "waiting", reviews: "waiting" });
  });

  it("moves each agent on only when its own source answers", () => {
    const scans = [scan("Walmart", "found", 3), scan("Shopify", "scanning"), scan("Amazon", "scanning"), scan("TikTok", "found", 8)];
    const progress = readProgress([step("search", "running")], scans);
    expect(stateOf(progress)).toEqual({ google: "working", amazon: "working", tiktok: "done", reviews: "waiting" });
    expect(progress.cards[0]).toMatchObject({ done: 1, total: 2 });
  });

  it("keeps Amazon waiting between its scan and the price comparison", () => {
    const progress = readProgress([step("search", "running")], [scan("Amazon", "found", 8), scan("Shopify", "scanning")]);
    expect(progress.cards[1]).toMatchObject({ state: "waiting", done: 1, total: 2 });
  });

  it("says when a source didn't answer instead of calling it done", () => {
    const progress = readProgress([step("search", "done")], [scan("Walmart", "failed"), scan("TikTok", "unavailable"), scan("Amazon", "empty")]);
    expect(stateOf(progress)).toMatchObject({ google: "failed", tiktok: "failed" });
  });

  it("is complete only when every agent and the verdict are", () => {
    const scans = [scan("Walmart", "found", 3), scan("Amazon", "found", 8), scan("TikTok", "empty")];
    const steps = [step("search", "done"), step("competitors", "done", "11 competitors"), step("reviews", "failed")];
    const almost = readProgress([...steps, step("strategist", "running")], scans);
    expect(almost.total - almost.done).toBe(1);
    const finished = readProgress([...steps, step("strategist", "done")], scans);
    expect(finished.done).toBe(finished.total);
  });
});
