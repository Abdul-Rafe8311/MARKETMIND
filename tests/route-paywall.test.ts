import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  userId: "u1" as string | null,
  plan: "free" as "free" | "pro" | "max",
  report: { result: { product: "ice roller" } } as { result: { product: string } } | null,
  recordPrices: vi.fn(),
  upsert: vi.fn(),
  findCompetitor: vi.fn(),
  sendReportEmail: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getUser: async () => (state.userId ? { id: state.userId } : null),
  createServerSupabase: async () => ({ from: () => ({ select: async () => ({ data: [] }) }) }),
}));
vi.mock("@/lib/profile", () => ({ requireProfile: async () => ({ id: state.userId, plan: state.plan }) }));
vi.mock("@/lib/full-report", () => ({ loadFullReport: async () => state.report }));
vi.mock("@/agents/price-watch", () => ({ recordPrices: state.recordPrices }));
vi.mock("@/lib/saved", () => ({ findCompetitor: state.findCompetitor }));
vi.mock("@/lib/email/report-email", () => ({ sendReportEmail: state.sendReportEmail, DAILY_EMAIL_LIMIT: 20 }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({ from: () => ({ upsert: state.upsert, delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }) }) }),
}));

const REPORT = "11111111-1111-4111-8111-111111111111";
const json = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });
const watch = async (body: unknown = { watching: true }) => {
  const { POST } = await import("@/app/api/reports/[id]/watch/route");
  return POST(new Request("https://app.test/x", json(body)), { params: Promise.resolve({ id: REPORT }) });
};
const save = async (body: unknown = { save: true, link: "https://example.com/p", reportId: REPORT }) => {
  const { POST } = await import("@/app/api/saved/route");
  return POST(new Request("https://app.test/x", json(body)));
};

beforeEach(() => {
  vi.clearAllMocks();
  state.userId = "u1";
  state.plan = "free";
  state.report = { result: { product: "ice roller" } };
  state.upsert.mockResolvedValue({ error: null });
  state.recordPrices.mockResolvedValue(null);
  state.findCompetitor.mockResolvedValue({ name: "Rival" });
});

describe("price watch is Max only", () => {
  it("turns away signed-out visitors", async () => {
    state.userId = null;
    expect((await watch()).status).toBe(401);
  });

  it.each(["free", "pro"] as const)("turns away %s, and runs no search", async (plan) => {
    state.plan = plan;
    expect((await watch()).status).toBe(403);
    expect(state.recordPrices).not.toHaveBeenCalled();
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it("lets Max watch their own report", async () => {
    state.plan = "max";
    expect((await watch()).status).toBe(200);
    expect(state.upsert).toHaveBeenCalledWith({ report_id: REPORT, product: "ice roller" });
  });

  it("answers 404 for a report that isn't theirs", async () => {
    state.plan = "max";
    state.report = null;
    expect((await watch()).status).toBe(404);
    expect(state.upsert).not.toHaveBeenCalled();
  });
});

describe("saving competitors is Pro and up", () => {
  it("turns away free, and saves nothing", async () => {
    expect((await save()).status).toBe(403);
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it.each(["pro", "max"] as const)("lets %s save a competitor from their own report", async (plan) => {
    state.plan = plan;
    expect((await save()).status).toBe(200);
  });

  it("refuses something that isn't in the report", async () => {
    state.plan = "pro";
    state.findCompetitor.mockResolvedValue(null);
    expect((await save()).status).toBe(404);
    expect(state.upsert).not.toHaveBeenCalled();
  });
});

describe("emailing a report", () => {
  const email = async (id: string) => {
    const { POST } = await import("@/app/api/reports/[id]/email/route");
    return POST(new Request("https://app.test/x", json({ to: "victim@example.com" })), { params: Promise.resolve({ id }) });
  };

  it("turns away signed-out visitors", async () => {
    state.userId = null;
    expect((await email(REPORT)).status).toBe(401);
    expect(state.sendReportEmail).not.toHaveBeenCalled();
  });

  it("answers 404 for an id that isn't one, without sending", async () => {
    expect((await email("../../etc")).status).toBe(404);
    expect(state.sendReportEmail).not.toHaveBeenCalled();
  });

  it("sends only to the signed-in owner and never reads a recipient from the request", async () => {
    state.sendReportEmail.mockResolvedValue("sent");
    expect((await email(REPORT)).status).toBe(200);
    expect(state.sendReportEmail).toHaveBeenCalledWith(expect.objectContaining({ userId: "u1", reportId: REPORT, type: "manual" }));
    expect(JSON.stringify(state.sendReportEmail.mock.calls)).not.toContain("victim");
  });

  it("answers 429 when the day's limit is reached", async () => {
    state.sendReportEmail.mockResolvedValue("limit");
    expect((await email(REPORT)).status).toBe(429);
  });
});

describe("exporting reports", () => {
  it("turns away signed-out visitors", async () => {
    state.userId = null;
    const { GET } = await import("@/app/api/reports/export/route");
    expect((await GET()).status).toBe(401);
  });
});
