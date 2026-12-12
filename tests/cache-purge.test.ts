import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), lt: vi.fn(), select: vi.fn() }));

vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabase: () => ({ from: mocks.from }) }));

import { purgeExpiredCache } from "@/lib/cache";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({ delete: () => ({ lt: mocks.lt }) });
  mocks.lt.mockReturnValue({ select: mocks.select });
  mocks.select.mockResolvedValue({ data: [{ key: "a" }, { key: "b" }], error: null });
});

describe("purging the cache", () => {
  it("deletes only expired rows, and only from the cache table", async () => {
    const before = Date.now();
    expect(await purgeExpiredCache()).toBe(2);
    expect(mocks.from).toHaveBeenCalledOnce();
    expect(mocks.from).toHaveBeenCalledWith("cache");
    const [column, cutoff] = mocks.lt.mock.calls[0];
    expect(column).toBe("expires_at");
    expect(Date.parse(cutoff)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(cutoff)).toBeLessThanOrEqual(Date.now());
  });

  it("reports a database error instead of hiding it", async () => {
    mocks.select.mockResolvedValue({ data: null, error: { message: "down" } });
    await expect(purgeExpiredCache()).rejects.toThrow(/down/);
  });
});
