import { beforeEach, describe, expect, it, vi } from "vitest";

const ADMIN = "aaaaaaaa-0000-4000-8000-000000000001";
const USER = "bbbbbbbb-0000-4000-8000-000000000002";

const mocks = vi.hoisted(() => ({
  signedIn: null as string | null,
  rpc: vi.fn(),
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
  revalidatePath: mocks.revalidatePath,
  unstable_cache: <T>(fn: () => T) => fn,
}));
vi.mock("@/lib/supabase/server", () => ({ getUser: async () => (mocks.signedIn ? { id: mocks.signedIn } : null) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    rpc: mocks.rpc,
    from: () => ({
      select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: { is_admin: id === ADMIN }, error: null }) }) }),
    }),
  }),
}));

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
};
const idle = { status: "idle", message: "" } as const;
const is404 = { digest: expect.stringContaining("404") };

beforeEach(() => {
  mocks.signedIn = null;
  mocks.rpc.mockReset().mockResolvedValue({ data: {}, error: null });
  mocks.revalidateTag.mockClear();
  mocks.revalidatePath.mockClear();
});

const ACTIONS = [
  ["setPlanAction", { userId: USER, plan: "pro", until: "", note: "gift" }],
  ["resetUsageAction", { userId: USER, note: "" }],
  ["addReportsAction", { userId: USER, count: "5", note: "" }],
] as const;

describe("every admin action", () => {
  it.each(ACTIONS)("%s answers 404 to a normal user and a signed-out visitor, and changes nothing", async (name, fields) => {
    const actions = await import("@/app/(app)/admin/actions");
    mocks.signedIn = USER;
    await expect(actions[name](idle, form(fields))).rejects.toMatchObject(is404);
    mocks.signedIn = null;
    await expect(actions[name](idle, form(fields))).rejects.toMatchObject(is404);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("runs for the admin, as the admin, and clears the user's cached profile", async () => {
    const { setPlanAction, resetUsageAction, addReportsAction } = await import("@/app/(app)/admin/actions");
    mocks.signedIn = ADMIN;
    await expect(setPlanAction(idle, form({ userId: USER, plan: "pro", until: "2999-01-31", note: "gift" }))).resolves.toMatchObject({
      status: "done",
    });
    expect(mocks.rpc).toHaveBeenLastCalledWith("admin_set_plan", {
      p_admin: ADMIN,
      p_user: USER,
      p_plan: "pro",
      p_until: "2999-01-31T23:59:59Z",
      p_note: "gift",
    });
    expect(mocks.revalidateTag).toHaveBeenCalledWith(`profile-${USER}`);

    await resetUsageAction(idle, form({ userId: USER, note: "" }));
    expect(mocks.rpc).toHaveBeenLastCalledWith("admin_reset_usage", { p_admin: ADMIN, p_user: USER, p_note: "" });
    await addReportsAction(idle, form({ userId: USER, count: "7", note: "" }));
    expect(mocks.rpc).toHaveBeenLastCalledWith("admin_add_reports", { p_admin: ADMIN, p_user: USER, p_count: 7, p_note: "" });
  });

  it("removing the override sends no plan", async () => {
    const { setPlanAction } = await import("@/app/(app)/admin/actions");
    mocks.signedIn = ADMIN;
    await setPlanAction(idle, form({ userId: USER, plan: "none", until: "2999-01-31", note: "" }));
    expect(mocks.rpc).toHaveBeenLastCalledWith("admin_set_plan", { p_admin: ADMIN, p_user: USER, p_plan: null, p_until: null, p_note: "" });
  });

  it("shows the database's plain message, and hides anything else", async () => {
    const { setPlanAction } = await import("@/app/(app)/admin/actions");
    mocks.signedIn = ADMIN;
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "22023", message: "Add a note saying why." } });
    await expect(setPlanAction(idle, form({ userId: USER, plan: "max", until: "", note: "" }))).resolves.toEqual({
      status: "error",
      message: "Add a note saying why.",
    });
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000", message: "connection to 10.0.0.5 refused" } });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(setPlanAction(idle, form({ userId: USER, plan: "max", until: "", note: "x" }))).resolves.toEqual({
      status: "error",
      message: "That didn't save. Try again.",
    });
    log.mockRestore();
  });

  it("refuses bad input before asking the database", async () => {
    const { setPlanAction, addReportsAction } = await import("@/app/(app)/admin/actions");
    mocks.signedIn = ADMIN;
    await expect(setPlanAction(idle, form({ userId: "nope", plan: "pro", until: "", note: "x" }))).resolves.toMatchObject({ status: "error" });
    await expect(setPlanAction(idle, form({ userId: USER, plan: "enterprise", until: "", note: "x" }))).resolves.toMatchObject({ status: "error" });
    await expect(addReportsAction(idle, form({ userId: USER, count: "1.5", note: "" }))).resolves.toMatchObject({ status: "error" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("the database refusing a non-admin shows as a 404 too", async () => {
    const { resetUsageAction } = await import("@/app/(app)/admin/actions");
    mocks.signedIn = ADMIN;
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "Not an admin" } });
    await expect(resetUsageAction(idle, form({ userId: USER, note: "" }))).rejects.toMatchObject(is404);
  });
});
