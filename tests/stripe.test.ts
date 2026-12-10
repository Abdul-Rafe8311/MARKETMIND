import { beforeAll, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PRICE_PRO", "price_pro");
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PRICE_MAX", "price_max");
});

describe("plan from Stripe prices", () => {
  it.each([
    [["price_pro"], "pro"],
    [["price_max"], "max"],
    [["price_pro", "price_max"], "max"],
    [["price_unknown"], "free"],
    [[], "free"],
  ])("%j gives %s", async (prices, plan) => {
    // Imported late, because public-env reads the environment when it loads.
    const { planForPrices } = await import("@/lib/stripe");
    expect(planForPrices(prices)).toBe(plan);
  });
});
