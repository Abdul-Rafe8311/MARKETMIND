import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  // The fixtures module reads this once, when it loads.
  process.env.MOCK_MODE = "true";
  return { rpc: vi.fn() };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    rpc: mocks.rpc,
    from: () => ({ update: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }), upsert: async () => ({ error: null }), insert: async () => ({ error: null }) }),
  }),
}));
vi.mock("@/lib/report-cost", () => ({ saveReportCost: vi.fn() }));
vi.mock("@/lib/email/report-email", () => ({ emailFinishedReport: vi.fn(async () => "off") }));

import { runPipeline } from "@/agents/pipeline";
import { reportResultSchema } from "@/lib/schemas/report";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.rpc.mockResolvedValue({ error: null });
});

describe("researching in mock mode", () => {
  it("finishes a report for any country from the saved results, and keeps its country", async () => {
    const countries = ["WW", "FR", "PK", "JP"] as const;
    // Together, because mock mode paces each step to look live.
    await Promise.all(countries.map((country) => runPipeline({ reportId: country, userId: "u1", query: "posture corrector", plan: "max", country })));

    expect(mocks.rpc.mock.calls.map(([name]) => name)).toEqual(Array(countries.length).fill("complete_report"));
    for (const [, args] of mocks.rpc.mock.calls) {
      const result = reportResultSchema.parse(args.p_result);
      expect(result.country).toBe(args.p_report_id);
      // The saved results are in dollars, so the report is too, whatever the country. Only the display converts.
      expect(result.currency).toBe("USD");
    }
  }, 30_000);
});
