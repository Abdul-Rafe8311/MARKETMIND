import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchAmazon } from "@/lib/amazon";
import { countryOf } from "@/lib/countries";
import { searchGoogleShopping } from "@/lib/serper";

const db = vi.hoisted(() => {
  // The fixtures module reads this once, when it loads, so a MOCK_MODE left in the shell must be cleared first.
  process.env.MOCK_MODE = "";
  return { cache: new Map<string, unknown>() };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: () => {
      let key = "";
      const query = {
        select: () => query,
        eq: (_column: string, value: string) => {
          key = value;
          return query;
        },
        gt: () => query,
        maybeSingle: async () => ({ data: db.cache.has(key) ? { data: db.cache.get(key) } : null }),
        upsert: async (row: { key: string; data: unknown }) => {
          db.cache.set(row.key, row.data);
          return { error: null };
        },
      };
      return query;
    },
  }),
}));

type Call = { url: string; body: Record<string, unknown> };
const calls: Call[] = [];

const listing = (price: string) => ({ shopping: [{ title: "Ice Roller", source: "Shop", link: "https://shop.example/ice", price, rating: 4.5, ratingCount: 10 }] });
const amazonProduct = (currency: string, value = 12) => ({ title: "Ice Roller", url: "https://www.amazon.fr/dp/B1", price: { value, currency }, stars: 4.5, reviewsCount: 90 });

/** Stands in for Serper and Apify, and records what each was asked. */
function fakeServices({ serper, amazon }: { serper?: (body: Record<string, unknown>) => unknown; amazon?: unknown[] }) {
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    const reply = (data: unknown) => new Response(JSON.stringify(data));
    calls.push({ url, body });
    if (url.includes("serper.dev")) return reply(serper?.(body) ?? listing("$10.00"));
    if (url.includes("/users/me/limits")) return reply({ data: { current: { monthlyUsageUsd: 1 } } });
    if (url.includes("/runs?") || url.includes("/actor-runs/")) return reply({ data: { id: "run", defaultDatasetId: "set", usageTotalUsd: 0 } });
    if (url.includes("/datasets/")) return reply(amazon ?? []);
    return new Response("down", { status: 503 });
  });
}

beforeEach(() => {
  db.cache.clear();
  calls.length = 0;
  vi.stubEnv("MOCK_MODE", "");
  vi.stubEnv("APIFY_TOKEN", "test");
  vi.stubEnv("SERPER_API_KEY", "test");
});

describe("Google Shopping by country", () => {
  it("asks Serper for that country and language, and reads prices in that currency", async () => {
    fakeServices({ serper: () => listing("12,99 €") });
    const found = await searchGoogleShopping("ice roller", countryOf("FR"));
    expect(calls[0].body).toEqual({ q: "ice roller", gl: "fr", hl: "fr" });
    expect(found).toMatchObject([{ price: 12.99 }]);
  });

  it("leaves out a price in another currency, so currencies never mix", async () => {
    fakeServices({ serper: () => listing("$12.99") });
    expect(await searchGoogleShopping("ice roller", countryOf("FR"))).toEqual([]);
  });

  it("keeps each country's results apart in the cache, and reuses a country's own", async () => {
    fakeServices({ serper: (body) => listing(body.gl === "fr" ? "10,00 €" : "9,00 €") });
    expect(await searchGoogleShopping("ice roller", countryOf("FR"))).toMatchObject([{ price: 10 }]);
    expect(await searchGoogleShopping("ice roller", countryOf("DE"))).toMatchObject([{ price: 9 }]);
    expect(await searchGoogleShopping("ice roller", countryOf("FR"))).toMatchObject([{ price: 10 }]);
    expect(calls.filter(({ url }) => url.includes("serper.dev"))).toHaveLength(2);
    expect(db.cache.size).toBe(2);
  });

  it("asks for worldwide in dollars, as before", async () => {
    fakeServices({});
    await searchGoogleShopping("ice roller", countryOf("WW"));
    expect(calls[0].body).toMatchObject({ gl: "us", hl: "en" });
  });
});

describe("Amazon by country", () => {
  const actorInputs = () => calls.filter(({ url }) => url.includes("/acts/")).map(({ body }) => body);

  it.each([
    ["GB", "amazon.co.uk", "GBP"],
    ["FR", "amazon.fr", "EUR"],
    ["DE", "amazon.de", "EUR"],
    ["IN", "amazon.in", "INR"],
    ["AE", "amazon.ae", "AED"],
    ["SA", "amazon.sa", "SAR"],
    ["WW", "amazon.com", "USD"],
  ] as const)("searches the %s store (%s)", async (code, domain, currency) => {
    fakeServices({ amazon: [amazonProduct(currency)] });
    const found = await searchAmazon("ice roller", () => {}, countryOf(code), 5);
    expect(actorInputs()[0]).toMatchObject({ domain });
    expect(found).toHaveLength(1);
  });

  it("drops a product the store priced in a different currency", async () => {
    fakeServices({ amazon: [amazonProduct("USD")] });
    expect(await searchAmazon("ice roller", () => {}, countryOf("FR"), 5)).toEqual([]);
  });

  it("keeps each country's results apart in the cache", async () => {
    fakeServices({ amazon: [amazonProduct("EUR")] });
    await searchAmazon("ice roller", () => {}, countryOf("FR"), 5);
    await searchAmazon("ice roller", () => {}, countryOf("FR"), 5);
    expect(actorInputs()).toHaveLength(1);
    await searchAmazon("ice roller", () => {}, countryOf("DE"), 5);
    expect(actorInputs()).toHaveLength(2);
  });

  it("has no store to search for a country without one", async () => {
    await expect(searchAmazon("ice roller", () => {}, countryOf("PK"), 5)).rejects.toThrow("No Amazon store");
  });
});
