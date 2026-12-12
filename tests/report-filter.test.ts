import { describe, expect, it } from "vitest";
import { filterReports, type ReportFilter } from "@/lib/report-filter";
import type { ReportSummary } from "@/lib/report-summary";
import type { Verdict } from "@/lib/supabase/types";

const report = (id: string, title: string, verdict: Verdict, score: number, day: number): ReportSummary => ({
  id,
  title,
  verdict,
  score,
  createdAt: `2026-12-0${day}T00:00:00Z`,
  date: "",
  detail: "",
  image: null,
  suggestedPrice: null,
  country: "WW",
});

const REPORTS = [report("ice", "Ice roller", "GO", 75, 1), report("seat", "Dog car seat", "RISKY", 65, 3), report("bed", "Dog bed", "NO-GO", 20, 2)];

const ids = (filter: Partial<ReportFilter>) => filterReports(REPORTS, { search: "", verdict: "all", sort: "newest", ...filter }).map(({ id }) => id);

describe("report history", () => {
  it("finds every word, in any case and order", () => {
    expect(ids({ search: " SEAT dog " })).toEqual(["seat"]);
    expect(ids({ search: "zebra" })).toEqual([]);
  });

  it("keeps one verdict", () => {
    expect(ids({ verdict: "NO-GO" })).toEqual(["bed"]);
  });

  it.each([
    ["newest", ["seat", "bed", "ice"]],
    ["oldest", ["ice", "bed", "seat"]],
    ["highest", ["ice", "seat", "bed"]],
    ["lowest", ["bed", "seat", "ice"]],
  ] as const)("sorts by %s", (sort, order) => {
    expect(ids({ sort })).toEqual(order);
  });
});
