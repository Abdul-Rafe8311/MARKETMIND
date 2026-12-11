import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { countReports } from "@/lib/report-stats";

describe("countReports", () => {
  it("counts each verdict", () => {
    const stats = countReports([{ verdict: "GO" }, { verdict: "GO" }, { verdict: "NO-GO" }]);
    expect(stats).toEqual({ total: 3, byVerdict: { GO: 2, RISKY: 0, "NO-GO": 1 } });
  });
});

describe("toCsv", () => {
  it("quotes text and leaves gaps empty", () => {
    expect(
      toCsv([
        ["a", "score"],
        ['6" roller, blue', 75],
        ["b", null],
      ]),
    ).toBe('"a","score"\r\n"6"" roller, blue",75\r\n"b",');
  });

  it("stops a spreadsheet running a product name as a formula", () => {
    expect(toCsv([["=HYPERLINK(1)"]])).toBe('"\'=HYPERLINK(1)"');
  });
});
