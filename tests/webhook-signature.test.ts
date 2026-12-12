import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "whsec_test_secret";
const USER = "bbbbbbbb-0000-4000-8000-000000000002";

const db = vi.hoisted(() => ({ claimed: new Set<string>(), updates: [] as Record<string, unknown>[] }));

vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test_secret");
vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_unused");
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: <T>(fn: () => T) => fn }));
// The signature check is the real Stripe code. Only the plan lookup, which would call Stripe, is replaced.
vi.mock("@/lib/stripe", async (original) => ({ ...(await original<typeof import("@/lib/stripe")>()), currentPlan: async () => "pro" }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => ({
      insert: async ({ id }: { id: string }) => {
        if (db.claimed.has(id)) return { error: { code: "23505", message: "duplicate" } };
        db.claimed.add(id);
        return { error: null };
      },
      delete: () => ({ eq: async (_column: string, id: string) => (db.claimed.delete(id), { error: null }) }),
      update: (changes: Record<string, unknown>) => {
        if (table === "profiles") db.updates.push(changes);
        return { eq: () => ({ select: async () => ({ data: [{ id: USER }], error: null }) }) };
      },
    }),
  }),
}));

import { POST } from "@/app/api/stripe/webhook/route";

const stripe = new Stripe("sk_test_unused");
const payload = (id = "evt_1") =>
  JSON.stringify({
    id,
    object: "event",
    type: "checkout.session.completed",
    data: { object: { payment_status: "paid", client_reference_id: USER, customer: "cus_1" } },
  });
const sign = (body: string, timestamp?: number) => stripe.webhooks.generateTestHeaderString({ payload: body, secret: SECRET, timestamp });
const send = (body: string, signature: string | null) =>
  POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", headers: signature ? { "stripe-signature": signature } : {}, body }));

beforeEach(() => {
  db.claimed.clear();
  db.updates.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the Stripe webhook's signature", () => {
  it("applies the plan for a correctly signed event", async () => {
    const body = payload();
    expect((await send(body, sign(body))).status).toBe(200);
    expect(db.updates).toEqual([expect.objectContaining({ plan: "pro", stripe_customer_id: "cus_1" })]);
  });

  it("refuses an event with no signature, and changes nothing", async () => {
    expect((await send(payload(), null)).status).toBe(400);
    expect(db.updates).toEqual([]);
  });

  it("refuses a signature made with the wrong secret", async () => {
    const body = payload();
    const forged = stripe.webhooks.generateTestHeaderString({ payload: body, secret: "whsec_someone_else" });
    expect((await send(body, forged)).status).toBe(400);
    expect(db.updates).toEqual([]);
  });

  it("refuses a body changed after it was signed", async () => {
    const signature = sign(payload());
    const tampered = payload().replace(USER, "cccccccc-0000-4000-8000-000000000003");
    expect((await send(tampered, signature)).status).toBe(400);
    expect(db.updates).toEqual([]);
  });

  it("refuses a correctly signed event that is too old to be fresh", async () => {
    const body = payload();
    const tenMinutesAgo = Math.floor(Date.now() / 1000) - 600;
    expect((await send(body, sign(body, tenMinutesAgo))).status).toBe(400);
    expect(db.updates).toEqual([]);
  });

  it("ignores a replay of an event it already handled", async () => {
    const body = payload();
    await send(body, sign(body));
    expect((await send(body, sign(body))).status).toBe(200);
    expect(db.updates).toHaveLength(1);
  });

  it("lets Stripe retry when saving the plan fails", async () => {
    const body = payload("evt_retry");
    db.claimed.add("evt_other");
    vi.doMock("@/lib/stripe", async (original) => ({ ...(await original<typeof import("@/lib/stripe")>()), currentPlan: async () => "free" }));
    vi.resetModules();
    const { POST: failing } = await import("@/app/api/stripe/webhook/route");
    const response = await failing(new Request("http://localhost/x", { method: "POST", headers: { "stripe-signature": sign(body) }, body }));
    expect(response.status).toBe(500);
    expect(db.claimed.has("evt_retry")).toBe(false);
    vi.doUnmock("@/lib/stripe");
  });
});
