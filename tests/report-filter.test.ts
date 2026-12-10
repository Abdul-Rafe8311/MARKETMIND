import { describe, expect, it } from "vitest";
import { filterReports, type ReportFilter } from "@/lib/report-filter";
import type { ReportSummary } from "@/lib/report-summary";
import type { Verdict } from "@/lib/supabase/types";

const report = (id: string, title: string, verdict: Verdict | null, score: number | null, day: number): ReportSummary => ({
  id,
  title,
  status: verdict ? "done" : "failed",
  verdict,
  score,
  createdAt: `2026-12-0${day}T00:00:00Z`,
  date: "",
  detail: "",
});

const REPORTS = [
  report("ice", "Ice roller", "GO", 75, 1),
  report("seat", "Dog car seat", "RISKY", 65, 3),
  report("bed", "Dog bed", "NO-GO", 20, 2),
  report("lost", "Dog whistle", null, null, 4),
];

const ids = (filter: Partial<ReportFilter>) =>
  filterReports(REPORTS, { search: "", verdict: "all", sort: "newest", ...filter }).map(({ id }) => id);

describe("report history", () => {
  it("finds every word, in any case and order", () => {
    expect(ids({ search: " SEAT dog " })).toEqual(["seat"]);
    expect(ids({ search: "zebra" })).toEqual([]);
  });

  it("keeps one verdict", () => {
    expect(ids({ verdict: "NO-GO" })).toEqual(["bed"]);
  });

  it.each([
    ["newest", ["lost", "seat", "bed", "ice"]],
    ["oldest", ["ice", "bed", "seat", "lost"]],
    ["highest", ["ice", "seat", "bed", "lost"]],
    ["lowest", ["bed", "seat", "ice", "lost"]],
  ] as const)("sorts by %s, with unscored reports last by score", (sort, order) => {
    expect(ids({ sort })).toEqual(order);
  });
});
