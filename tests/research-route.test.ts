import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  profile: vi.fn(),
  runPipeline: vi.fn(),
  saveCountry: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after: (task: () => unknown) => void task() }));
vi.mock("@/agents/pipeline", () => ({ runPipeline: mocks.runPipeline }));
vi.mock("@/lib/supabase/server", () => ({ getUser: mocks.getUser }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    rpc: mocks.rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.profile }) }), update: mocks.saveCountry }),
  }),
}));

import { POST } from "@/app/api/research/route";

const REPORT = "11111111-1111-4111-8111-111111111111";
const post = (body: unknown) =>
  POST(new Request("http://localhost/api/research", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ id: "user-1" });
  mocks.profile.mockResolvedValue({ data: { plan: "pro", plan_override: null, plan_override_until: null } });
  mocks.rpc.mockResolvedValue({ data: { report_id: REPORT }, error: null });
  mocks.saveCountry.mockReturnValue({ eq: async () => ({ error: null }) });
});

describe("POST /api/research", () => {
  it("turns away signed-out visitors without touching the database", async () => {
    mocks.getUser.mockResolvedValue(null);
    expect((await post({ query: "ice roller" })).status).toBe(401);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it.each([{}, { query: "a" }, { query: "x".repeat(501) }, { query: 42 }])("rejects a bad query without spending a credit: %j", async (body) => {
    expect((await post(body)).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("starts the pipeline for the signed-in user's own plan", async () => {
    const response = await post({ query: "  ice roller " });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ reportId: REPORT });
    expect(mocks.rpc).toHaveBeenCalledWith("begin_report", { p_user_id: "user-1", p_query: "ice roller" });
    expect(mocks.runPipeline).toHaveBeenCalledWith({ reportId: REPORT, userId: "user-1", query: "ice roller", plan: "pro", country: "WW" });
  });

  it("researches worldwide when no country is sent", async () => {
    await post({ query: "ice roller" });
    expect(mocks.runPipeline.mock.calls[0][0]).toMatchObject({ country: "WW" });
  });

  it("passes on a country from the list, and saves it on the report", async () => {
    await post({ query: "ice roller", country: "FR" });
    expect(mocks.runPipeline.mock.calls[0][0]).toMatchObject({ country: "FR" });
    expect(mocks.saveCountry).toHaveBeenCalledWith({ country: "FR" });
  });

  it.each(["XX", "fr", "", null, 7, ["FR"], { code: "FR" }, "FR; drop table reports"])("defaults to worldwide for the country %j, and still starts", async (country) => {
    const response = await post({ query: "ice roller", country });
    expect(response.status).toBe(201);
    expect(mocks.runPipeline.mock.calls[0][0]).toMatchObject({ country: "WW" });
  });

  it("charges nothing extra for a country", async () => {
    await post({ query: "ice roller", country: "JP" });
    expect(mocks.rpc).toHaveBeenCalledWith("begin_report", { p_user_id: "user-1", p_query: "ice roller" });
  });

  it("still starts before migration 0014, when the column is missing", async () => {
    mocks.saveCountry.mockReturnValue({ eq: async () => ({ error: { code: "42703", message: "column does not exist" } }) });
    const response = await post({ query: "ice roller", country: "FR" });
    expect(response.status).toBe(201);
    expect(mocks.runPipeline.mock.calls[0][0]).toMatchObject({ country: "FR" });
  });

  it("ignores any plan or limit the browser sends", async () => {
    await post({ query: "ice roller", plan: "max", userId: "someone-else", reports: 999 });
    expect(mocks.rpc).toHaveBeenCalledWith("begin_report", { p_user_id: "user-1", p_query: "ice roller" });
    expect(mocks.runPipeline.mock.calls[0][0]).toMatchObject({ userId: "user-1", plan: "pro" });
  });

  it("answers 402 when no reports are left, and starts nothing", async () => {
    mocks.rpc.mockResolvedValue({ data: { report_id: null }, error: null });
    expect((await post({ query: "ice roller" })).status).toBe(402);
    expect(mocks.runPipeline).not.toHaveBeenCalled();
  });

  it.each(["running", "hourly"])("answers a friendly 429 when blocked for %s, and starts nothing", async (blocked) => {
    mocks.rpc.mockResolvedValue({ data: { blocked }, error: null });
    const response = await post({ query: "ice roller" });
    expect(response.status).toBe(429);
    expect((await response.json()).error).toMatch(/report/);
    expect(mocks.runPipeline).not.toHaveBeenCalled();
  });

  it("answers 500 when the database fails, and starts nothing", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "down", code: "XX000" } });
    expect((await post({ query: "ice roller" })).status).toBe(500);
    expect(mocks.runPipeline).not.toHaveBeenCalled();
  });

  it("still works before migration 0009 is run, by using the old function", async () => {
    mocks.rpc
      .mockResolvedValueOnce({ data: null, error: { message: "missing", code: "PGRST202" } })
      .mockResolvedValueOnce({ data: REPORT, error: null });
    expect((await post({ query: "ice roller" })).status).toBe(201);
    expect(mocks.rpc).toHaveBeenLastCalledWith("start_report", { p_user_id: "user-1", p_query: "ice roller" });
  });
});
