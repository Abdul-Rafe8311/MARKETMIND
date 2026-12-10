import { describe, expect, it } from "vitest";
import { connect, type Box } from "@/lib/connectors";
import { priceBands } from "@/lib/price-bands";
import type { AgentName, Json, StepStatus } from "@/lib/supabase/types";
import { readWorkflow, STAGE_IDS, type WorkflowStep } from "@/lib/workflow";

const AGENTS: AgentName[] = ["search", "competitors", "reviews", "strategist"];

const steps = (statuses: StepStatus[], outputs: Json[] = []): WorkflowStep[] =>
  AGENTS.map((agent, index) => ({ agent, status: statuses[index], output: outputs[index] ?? null }));

const states = (...args: Parameters<typeof readWorkflow>) => STAGE_IDS.map((id) => readWorkflow(...args).stages[id].state);

describe("the four agents on screen", () => {
  it("waits before anything has run", () => {
    expect(states([], "running")).toEqual(["pending", "pending", "pending", "pending"]);
    expect(readWorkflow([], "running").share).toBe(0);
  });

  it("counts only the sources that have answered", () => {
    const scans = [
      { name: "Amazon", status: "found", count: 12 },
      { name: "eBay", status: "scanning", count: 0 },
    ];
    const { stages } = readWorkflow(steps(["running", "pending", "pending", "pending"], [{ product: "ice roller", scans }]), "running");
    expect(stages.research).toMatchObject({ state: "running", done: 2, total: 3 });
  });

  it("keeps writing until the strategist is done", () => {
    expect(states(steps(["done", "done", "done", "running"]), "running")).toEqual(["completed", "completed", "running", "running"]);
    expect(states(steps(["done", "done", "done", "done"]), "running")).toEqual(["completed", "completed", "completed", "running"]);
  });

  it("is only finished once the report is saved", () => {
    expect(readWorkflow(steps(["done", "done", "done", "done"]), "running").share).toBeLessThan(1);
    const done = readWorkflow(steps(["done", "done", "done", "done"]), "done");
    expect([done.share, done.stages.decision.state]).toEqual([1, "completed"]);
  });

  it("blames only the agent that broke", () => {
    expect(states(steps(["failed", "failed", "failed", "failed"]), "failed")).toEqual(["failed", "pending", "pending", "pending"]);
    expect(states(steps(["done", "failed", "failed", "failed"]), "failed")).toEqual(["completed", "failed", "pending", "pending"]);
  });

  it("carries on without reviews", () => {
    expect(states(steps(["done", "done", "failed", "running"]), "running")).toEqual(["completed", "completed", "failed", "running"]);
  });

  it("ignores progress it can't read", () => {
    expect(readWorkflow(steps(["running", "pending", "pending", "pending"], [{ scans: "soon" }]), "running").search.scans).toEqual([]);
  });
});

describe("the lines between them", () => {
  const box = (left: number, top: number): Box => ({ left, top, width: 100, height: 200 });

  it.each([
    ["a row", [box(0, 0), box(150, 0), box(300, 0), box(450, 0)], [2, 1, 2]],
    ["a square", [box(0, 0), box(150, 0), box(0, 260), box(150, 260)], [2, 1, 2]],
    ["a column", [box(0, 0), box(0, 260), box(0, 520), box(0, 780)], [1, 1, 1]],
  ])("joins %s", (_name, boxes, counts) => {
    const links = connect(boxes);
    expect(links.map(({ paths }) => paths.length)).toEqual(counts);
    expect(links.flatMap(({ paths }) => paths).join()).not.toMatch(/NaN|undefined/);
  });
});

describe("price bands", () => {
  it("counts every price once", () => {
    expect(priceBands([10, 12, 20, 40], 3).map(({ count }) => count)).toEqual([2, 1, 1]);
    expect(priceBands([9, 9], 3).map(({ count }) => count)).toEqual([2, 0, 0]);
    expect(priceBands([], 3)).toEqual([]);
  });
});
