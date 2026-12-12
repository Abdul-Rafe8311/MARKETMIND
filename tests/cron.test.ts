import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ checkDueWatches: vi.fn(), failStaleReports: vi.fn(), purgeExpiredCache: vi.fn() }));

vi.mock("@/agents/price-watch", () => ({ checkDueWatches: mocks.checkDueWatches }));
vi.mock("@/lib/cache", () => ({ purgeExpiredCache: mocks.purgeExpiredCache }));
vi.mock("@/lib/tasks", () => ({ failStaleReports: mocks.failStaleReports }));

import { GET } from "@/app/api/cron/price-watch/route";

const SECRET = "a-long-random-secret";
const call = (authorization?: string) =>
  GET(new Request("http://localhost/api/cron/price-watch", { headers: authorization === undefined ? {} : { authorization } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("CRON_SECRET", SECRET);
  mocks.checkDueWatches.mockResolvedValue({ checked: 2, failed: 0 });
  mocks.failStaleReports.mockResolvedValue(1);
  mocks.purgeExpiredCache.mockResolvedValue(7);
});

describe("the daily job's secret", () => {
  it.each([undefined, "", "Bearer", `Bearer ${SECRET}x`, `Bearer ${SECRET.slice(0, -1)}`, `bearer ${SECRET}`, "Bearer " + "x".repeat(SECRET.length), SECRET])(
    "turns away %j and runs nothing",
    async (header) => {
      expect((await call(header)).status).toBe(401);
      expect(mocks.checkDueWatches).not.toHaveBeenCalled();
      expect(mocks.failStaleReports).not.toHaveBeenCalled();
      expect(mocks.purgeExpiredCache).not.toHaveBeenCalled();
    },
  );

  it("runs for the right secret", async () => {
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ checked: 2, failed: 0, failedStale: 1, purgedCache: 7 });
  });

  it.each(["", undefined])("refuses everything when no secret is set (%j), even a header that matches 'Bearer '", async (value) => {
    if (value === undefined) vi.stubEnv("CRON_SECRET", undefined as unknown as string);
    else vi.stubEnv("CRON_SECRET", value);
    await expect(call("Bearer ")).rejects.toThrow(/CRON_SECRET/);
    expect(mocks.checkDueWatches).not.toHaveBeenCalled();
  });
});

describe("housekeeping", () => {
  it("still checks prices when failing stale reports breaks", async () => {
    mocks.failStaleReports.mockRejectedValue(new Error("database down"));
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(mocks.checkDueWatches).toHaveBeenCalledOnce();
    expect(await response.json()).toMatchObject({ failedStale: 0 });
  });

  it("still checks prices when purging the cache breaks", async () => {
    mocks.purgeExpiredCache.mockRejectedValue(new Error("database down"));
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(mocks.checkDueWatches).toHaveBeenCalledOnce();
    expect(await response.json()).toMatchObject({ purgedCache: 0 });
  });
});
