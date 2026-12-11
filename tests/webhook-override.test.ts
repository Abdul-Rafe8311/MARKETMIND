import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ updates: [] as Record<string, unknown>[] }));

vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test");
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: <T>(fn: () => T) => fn }));
vi.mock("@/lib/stripe", () => ({
  currentPlan: async () => "max",
  getStripe: () => ({
    webhooks: {
      constructEvent: (body: string) => JSON.parse(body),
    },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => ({
      insert: async () => ({ error: null }),
      delete: () => ({ eq: async () => ({ error: null }) }),
      update: (changes: Record<string, unknown>) => {
        if (table === "profiles") mocks.updates.push(changes);
        return { eq: () => ({ select: async () => ({ data: [{ id: "bbbbbbbb-0000-4000-8000-000000000002" }], error: null }) }) };
      },
    }),
  }),
}));

const event = (type: string, object: object) =>
  new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": "t=1,v1=x" },
    body: JSON.stringify({ id: `evt_${type}`, type, data: { object } }),
  });

beforeEach(() => {
  mocks.updates.length = 0;
});

describe("the Stripe webhook and a manual plan", () => {
  it.each([
    ["checkout.session.completed", { payment_status: "paid", client_reference_id: "bbbbbbbb-0000-4000-8000-000000000002", customer: "cus_1" }],
    ["customer.subscription.updated", { customer: "cus_1" }],
    ["customer.subscription.deleted", { customer: "cus_1" }],
  ])("%s writes the Stripe plan and never the override", async (type, object) => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(event(type, object));
    expect(response.status).toBe(200);
    expect(mocks.updates.length).toBeGreaterThan(0);
    for (const changes of mocks.updates) {
      expect(changes).toMatchObject({ plan: "max" });
      expect(Object.keys(changes).filter((key) => key.startsWith("plan_override") || key === "bonus_reports" || key === "is_admin")).toEqual([]);
    }
  });
});
