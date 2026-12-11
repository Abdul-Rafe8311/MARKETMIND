import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), revalidateTag: vi.fn(), userId: "u1" as string }));

vi.mock("next/cache", () => ({ revalidateTag: mocks.revalidateTag, unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/supabase/server", () => ({ getUser: async () => ({ id: mocks.userId }) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({ from: () => ({ update: (values: unknown) => (mocks.update(values), { eq: mocks.eq }) }) }),
}));

const form = (country: string, phone: string) => {
  const data = new FormData();
  data.set("country", country);
  data.set("phone", phone);
  return data;
};
const idle = { saved: false, error: null };

beforeEach(() => {
  mocks.update.mockReset();
  mocks.eq.mockReset().mockResolvedValue({ error: null });
  mocks.revalidateTag.mockReset();
});

describe("savePhoneAction", () => {
  it("saves the number in international form on the signed-in person's own row", async () => {
    const { savePhoneAction } = await import("@/app/(app)/contact-actions");
    await expect(savePhoneAction(idle, form("PK", "0300 1234567"))).resolves.toEqual({ saved: true, error: null });
    expect(mocks.update).toHaveBeenCalledWith({ phone: "+923001234567" });
    expect(mocks.eq).toHaveBeenCalledWith("id", "u1");
    expect(mocks.revalidateTag).toHaveBeenCalledWith("profile-u1");
  });

  it("refuses a bad number and writes nothing", async () => {
    const { savePhoneAction } = await import("@/app/(app)/contact-actions");
    const result = await savePhoneAction(idle, form("PK", "123"));
    expect(result.saved).toBe(false);
    expect(result.error).toBeTruthy();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("says so when the database fails, without its message", async () => {
    const { savePhoneAction } = await import("@/app/(app)/contact-actions");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.eq.mockResolvedValue({ error: { message: "secret detail" } });
    await expect(savePhoneAction(idle, form("PK", "3001234567"))).resolves.toEqual({ saved: false, error: "That didn't save. Try again." });
  });
});

describe("skipPhoneAction", () => {
  it("remembers the skip so the question isn't asked again", async () => {
    const { skipPhoneAction } = await import("@/app/(app)/contact-actions");
    await skipPhoneAction();
    expect(mocks.update).toHaveBeenCalledWith({ phone_prompt_skipped: true });
    expect(mocks.revalidateTag).toHaveBeenCalledWith("profile-u1");
  });
});
