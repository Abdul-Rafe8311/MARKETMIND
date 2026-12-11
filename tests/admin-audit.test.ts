import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabase: () => ({ rpc: mocks.rpc }) }));

const snapshot = { effective_plan: "free", plan_override: null, plan_override_until: null, reports_used: 3, bonus_reports: 0 };
const base = {
  id: "1",
  admin_email: "owner@example.com",
  target_user_id: "u1",
  target_email: "buyer@example.com",
  note: "Gift",
  created_at: "2026-01-02T00:00:00Z",
};

beforeEach(() => mocks.rpc.mockReset());

describe("loadAudit", () => {
  it("asks for the last 50 and words each change", async () => {
    const { loadAudit } = await import("@/lib/admin/audit");
    mocks.rpc.mockResolvedValue({
      error: null,
      data: [
        { ...base, action: "plan_override_set", before: snapshot, after: { ...snapshot, effective_plan: "max", plan_override: "max" } },
        { ...base, id: "2", action: "usage_reset", before: snapshot, after: { ...snapshot, reports_used: 0 } },
        { ...base, id: "3", action: "reports_added", before: snapshot, after: { ...snapshot, bonus_reports: 5 } },
      ],
    });
    const entries = await loadAudit();
    expect(mocks.rpc).toHaveBeenCalledWith("admin_audit", { p_limit: 50 });
    expect(entries.map((e) => e.change)).toEqual(["Free to Max", "Used this month: 3 to 0", "Extra reports this month: 0 to 5"]);
    expect(entries[0]).toMatchObject({ admin: "owner@example.com", user: "buyer@example.com", note: "Gift" });
  });

  it("names people who were removed", async () => {
    const { loadAudit } = await import("@/lib/admin/audit");
    mocks.rpc.mockResolvedValue({
      error: null,
      data: [{ ...base, admin_email: null, target_email: null, target_user_id: null, action: "usage_reset", before: snapshot, after: snapshot }],
    });
    expect(await loadAudit()).toMatchObject([{ admin: "Removed admin", user: "Removed user", userId: null }]);
  });

  it("fails loudly when the database does", async () => {
    const { loadAudit } = await import("@/lib/admin/audit");
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(loadAudit()).rejects.toThrow("Loading the audit log failed");
  });
});
