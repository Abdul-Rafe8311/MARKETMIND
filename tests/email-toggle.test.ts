import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), revalidateTag: vi.fn(), plan: "pro" as "free" | "pro" | "max" }));

vi.mock("next/cache", () => ({ revalidateTag: mocks.revalidateTag, unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/profile", () => ({ requireProfile: async () => ({ id: "u1", plan: mocks.plan }), profileTag: (id: string) => `profile-${id}` }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({ from: () => ({ update: (values: unknown) => (mocks.update(values), { eq: mocks.eq }) }) }),
}));

beforeEach(() => {
  mocks.plan = "pro";
  mocks.update.mockReset();
  mocks.eq.mockReset().mockResolvedValue({ error: null });
  mocks.revalidateTag.mockReset();
});

describe("setEmailReportsAction", () => {
  it("is refused on the free plan, and saves nothing", async () => {
    mocks.plan = "free";
    const { setEmailReportsAction } = await import("@/app/(app)/email-actions");
    await expect(setEmailReportsAction(true)).resolves.toEqual({ ok: false });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("is allowed on Max too", async () => {
    mocks.plan = "max";
    const { setEmailReportsAction } = await import("@/app/(app)/email-actions");
    await expect(setEmailReportsAction(true)).resolves.toEqual({ ok: true });
  });

  it("saves the choice on the signed-in person's own row and refreshes their profile", async () => {
    const { setEmailReportsAction } = await import("@/app/(app)/email-actions");
    await expect(setEmailReportsAction(true)).resolves.toEqual({ ok: true });
    expect(mocks.update).toHaveBeenCalledWith({ email_reports: true });
    expect(mocks.eq).toHaveBeenCalledWith("id", "u1");
    expect(mocks.revalidateTag).toHaveBeenCalledWith("profile-u1");
  });

  it("treats anything but true as off", async () => {
    const { setEmailReportsAction } = await import("@/app/(app)/email-actions");
    await setEmailReportsAction("yes" as unknown as boolean);
    expect(mocks.update).toHaveBeenCalledWith({ email_reports: false });
  });

  it("reports a failure without the database's message", async () => {
    const { setEmailReportsAction } = await import("@/app/(app)/email-actions");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.eq.mockResolvedValue({ error: { message: "secret" } });
    await expect(setEmailReportsAction(true)).resolves.toEqual({ ok: false });
  });
});
