import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), runSearch: vi.fn() }));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    rpc: mocks.rpc,
    from: () => ({ update: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }), upsert: async () => ({ error: null }), insert: async () => ({ error: null }) }),
  }),
}));
vi.mock("@/agents/search", () => ({ runSearch: mocks.runSearch }));
vi.mock("@/lib/report-cost", () => ({ saveReportCost: vi.fn() }));
vi.mock("@/lib/email/report-email", () => ({ emailFinishedReport: vi.fn() }));

import { NoCompetitorsError } from "@/agents/errors";
import { runPipeline } from "@/agents/pipeline";

const job = { reportId: "r1", userId: "u1", query: "ice roller", plan: "free", country: "WW" } as const;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.rpc.mockResolvedValue({ error: null });
});

describe("failing a report", () => {
  it("caps the refund when the search found nothing", async () => {
    mocks.runSearch.mockRejectedValue(new NoCompetitorsError("none"));
    await runPipeline(job);
    expect(mocks.rpc).toHaveBeenCalledWith("fail_report", { p_report_id: "r1", p_capped: true });
  });

  it("always refunds any other failure, such as a provider outage", async () => {
    mocks.runSearch.mockRejectedValue(new Error("Serper responded 500"));
    await runPipeline(job);
    expect(mocks.rpc).toHaveBeenCalledWith("fail_report", { p_report_id: "r1", p_capped: false });
  });

  it("still fails the report before migration 0009 is run", async () => {
    mocks.runSearch.mockRejectedValue(new Error("boom"));
    mocks.rpc.mockResolvedValueOnce({ error: { message: "missing", code: "PGRST202" } }).mockResolvedValueOnce({ error: null });
    await runPipeline(job);
    expect(mocks.rpc).toHaveBeenLastCalledWith("fail_report", { p_report_id: "r1" });
  });
});
