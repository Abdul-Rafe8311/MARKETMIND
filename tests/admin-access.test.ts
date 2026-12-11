import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ userId: null as string | null, admins: new Set<string>() }));

vi.mock("@/lib/supabase/server", () => ({ getUser: async () => (state.userId ? { id: state.userId } : null) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: () => ({
      select: () => ({
        eq: (_column: string, id: string) => ({ maybeSingle: async () => ({ data: { is_admin: state.admins.has(id) }, error: null }) }),
      }),
    }),
  }),
}));

const ADMIN = "aaaaaaaa-0000-4000-8000-000000000001";
const USER = "bbbbbbbb-0000-4000-8000-000000000002";

beforeEach(() => {
  state.userId = null;
  state.admins = new Set([ADMIN]);
});

describe("requireAdmin", () => {
  it("lets the admin through and says who they are", async () => {
    const { requireAdmin } = await import("@/lib/admin/access");
    state.userId = ADMIN;
    await expect(requireAdmin()).resolves.toBe(ADMIN);
  });

  it("answers 404 for a signed-in user who isn't an admin", async () => {
    const { requireAdmin } = await import("@/lib/admin/access");
    state.userId = USER;
    await expect(requireAdmin()).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });

  it("answers 404 for a signed-out visitor", async () => {
    const { requireAdmin } = await import("@/lib/admin/access");
    await expect(requireAdmin()).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });

  it("reads the flag fresh: an admin who loses it is out at once", async () => {
    const { requireAdmin } = await import("@/lib/admin/access");
    state.userId = ADMIN;
    await requireAdmin();
    state.admins.delete(ADMIN);
    await expect(requireAdmin()).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });
});

describe("the admin layout", () => {
  it("is where every admin page is gated", async () => {
    const { default: AdminLayout } = await import("@/app/(app)/admin/layout");
    state.userId = USER;
    await expect(AdminLayout({ children: null })).rejects.toMatchObject({ digest: expect.stringContaining("404") });
    state.userId = ADMIN;
    await expect(AdminLayout({ children: "page" })).resolves.toBe("page");
  });
});
