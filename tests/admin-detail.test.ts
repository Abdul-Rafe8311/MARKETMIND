import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  subscriptions: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabase: () => ({ rpc: mocks.rpc }) }));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ subscriptions: { list: mocks.subscriptions } }),
  planForPrices: (ids: string[]) => (ids.includes("price_max") ? "max" : "pro"),
}));

const ID = "bbbbbbbb-0000-4000-8000-000000000002";
const row = {
  id: ID,
  email: "buyer@example.com",
  name: "Sam Seller",
  phone: "+923001234567",
  provider: "email",
  plan: "free",
  plan_override: null,
  plan_override_until: null,
  plan_override_note: null,
  effective_plan: "free",
  reports_used: 2,
  bonus_reports: 0,
  quota_resets_at: "2999-01-01T00:00:00Z",
  stripe_customer_id: "cus_123",
  total_reports: 4,
  created_at: "2026-01-01T00:00:00Z",
  last_sign_in_at: null,
  is_admin: false,
  total_count: 1,
};

beforeEach(() => {
  mocks.rpc.mockReset();
  mocks.subscriptions.mockReset();
});

describe("loading one user", () => {
  it("returns what the admin needs", async () => {
    const { loadAdminUser } = await import("@/lib/admin/user-detail");
    mocks.rpc.mockResolvedValue({ data: [row], error: null });
    await expect(loadAdminUser(ID)).resolves.toMatchObject({
      email: "buyer@example.com",
      plan: "free",
      usedThisMonth: 2,
      limitThisMonth: 3,
      totalReports: 4,
    });
    expect(mocks.rpc).toHaveBeenCalledWith("admin_list_users", expect.objectContaining({ p_user_id: ID }));
  });

  it("answers null for an id nobody has, and never asks the database about nonsense", async () => {
    const { loadAdminUser } = await import("@/lib/admin/user-detail");
    mocks.rpc.mockResolvedValue({ data: [], error: null });
    await expect(loadAdminUser("cccccccc-0000-4000-8000-000000000009")).resolves.toBeNull();
    mocks.rpc.mockClear();
    await expect(loadAdminUser("not-an-id")).resolves.toBeNull();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("the page answers 404 for an unknown user", async () => {
    const { default: Page } = await import("@/app/(app)/admin/users/[id]/page");
    mocks.rpc.mockResolvedValue({ data: [], error: null });
    await expect(Page({ params: Promise.resolve({ id: ID }) })).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });
});

describe("Stripe status", () => {
  it("has nothing to ask without a customer", async () => {
    const { loadStripeStatus } = await import("@/lib/admin/user-detail");
    await expect(loadStripeStatus(null)).resolves.toEqual({ kind: "none" });
    expect(mocks.subscriptions).not.toHaveBeenCalled();
  });

  it("shows the plan and status of each subscription", async () => {
    const { loadStripeStatus } = await import("@/lib/admin/user-detail");
    mocks.subscriptions.mockResolvedValue({
      data: [
        {
          status: "active",
          cancel_at: null,
          cancel_at_period_end: true,
          items: { data: [{ price: { id: "price_max" }, current_period_end: 1_800_000_000 }] },
        },
      ],
    });
    await expect(loadStripeStatus("cus_123")).resolves.toMatchObject({
      kind: "found",
      subscriptions: [{ status: "active", plan: "max", ends: true }],
    });
  });

  it("says so, rather than failing the page, when Stripe is down", async () => {
    const { loadStripeStatus } = await import("@/lib/admin/user-detail");
    mocks.subscriptions.mockRejectedValue(new Error("Invalid API Key provided: sk_test_secret123"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(loadStripeStatus("cus_123")).resolves.toEqual({ kind: "error" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("sk_test_secret123");
    log.mockRestore();
  });
});
