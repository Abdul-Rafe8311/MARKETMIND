import { beforeEach, describe, expect, it, vi } from "vitest";
import { scanMarketplaces } from "@/agents/sources";
import { runReviews } from "@/agents/reviews";
import { shoppingQueries, webQueries } from "@/agents/queries";
import { countryOf } from "@/lib/countries";
import { DATA_LIMITS } from "@/lib/plans";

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

type Seen = { serper: string[]; tavily: string[]; actors: Record<string, Record<string, unknown>> };
const seen: Seen = { serper: [], tavily: [], actors: {} };

/** Stands in for every paid service, and writes down what each was asked. Nothing real is called. */
function fakeServices() {
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    const reply = (data: unknown) => new Response(JSON.stringify(data));
    if (url.includes("serper.dev")) {
      seen.serper.push(String(body.q));
      return reply({ shopping: [] });
    }
    if (url.includes("api.tavily.com/search")) {
      seen.tavily.push(String(body.query));
      return reply({ results: [] });
    }
    if (url.includes("/users/me/limits")) return reply({ data: { current: { monthlyUsageUsd: 1 } } });
    const actor = url.match(/\/acts\/([^/]+)\/runs/)?.[1];
    if (actor) seen.actors[actor] = body;
    if (url.includes("/runs?") || url.includes("/actor-runs/")) return reply({ data: { id: "run", defaultDatasetId: "set", usageTotalUsd: 0 } });
    if (url.includes("/datasets/")) return reply([]);
    return new Response("down", { status: 503 });
  });
}

const scan = (plan: keyof typeof DATA_LIMITS) =>
  scanMarketplaces("ice roller", null, { limits: DATA_LIMITS[plan], country: countryOf("WW"), onScan: () => {}, onCost: () => {} });

beforeEach(() => {
  db.cache.clear();
  seen.serper = [];
  seen.tavily = [];
  seen.actors = {};
  vi.stubEnv("MOCK_MODE", "");
  vi.stubEnv("APIFY_TOKEN", "test");
  vi.stubEnv("SERPER_API_KEY", "test");
  vi.stubEnv("TAVILY_API_KEY", "test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fakeServices();
});

describe("the limits of each plan", () => {
  it("are what the plans promise", () => {
    expect(DATA_LIMITS).toEqual({
      free: { tavilySearches: 3, serperQueries: 1, amazonItems: 5, tiktokVideos: 5, aliexpressItems: 0 },
      pro: { tavilySearches: 7, serperQueries: 2, amazonItems: 10, tiktokVideos: 10, aliexpressItems: 20 },
      max: { tavilySearches: 10, serperQueries: 4, amazonItems: 12, tiktokVideos: 12, aliexpressItems: 25 },
    });
  });

  it.each([
    [3, 1, 1, 1],
    [7, 3, 2, 2],
    [10, 4, 3, 3],
  ])("share %i Tavily searches between stores, Reddit and reviews as %i, %i and %i", (total, stores, reddit, reviews) => {
    const queries = webQueries("ice roller", total);
    expect([queries.stores.length, queries.reddit.length, queries.reviews.length]).toEqual([stores, reddit, reviews]);
    const all = [...queries.stores, ...queries.reddit, ...queries.reviews];
    expect(new Set(all).size).toBe(total);
  });

  it("asks Google with the product itself first, then other wordings", () => {
    expect(shoppingQueries("ice roller", 1)).toEqual(["ice roller"]);
    expect(shoppingQueries("ice roller", 4)).toHaveLength(4);
    expect(new Set(shoppingQueries("ice roller", 4)).size).toBe(4);
  });
});

describe("what one report asks of each service", () => {
  it.each([
    ["free", 1, 3 - 2, 5, 5, undefined],
    ["pro", 2, 7 - 4, 10, 10, 20],
    ["max", 4, 10 - 6, 12, 12, 25],
  ] as const)("%s: %i Serper queries, the store share of Tavily, and the item counts", async (plan, serper, tavilyStores, amazon, tiktok, aliexpress) => {
    await scan(plan);
    expect(seen.serper).toHaveLength(serper);
    expect(seen.tavily).toHaveLength(tavilyStores);
    expect(seen.actors["alfalfa~amazon-product-scraper"]).toMatchObject({ maxItems: amazon });
    expect(seen.actors["clockworks~tiktok-scraper"]).toMatchObject({ resultsPerPage: tiktok });
    if (aliexpress === undefined) expect(seen.actors["thirdwatch~aliexpress-product-scraper"]).toBeUndefined();
    else expect(seen.actors["thirdwatch~aliexpress-product-scraper"]).toMatchObject({ maxResults: aliexpress });
  });

  it("Free doesn't search AliExpress and doesn't list it", async () => {
    const { scans } = await scan("free");
    expect(scans.map(({ name }) => name)).not.toContain("AliExpress");
  });

  it("Pro searches AliExpress and lists it", async () => {
    const { scans } = await scan("pro");
    expect(scans.map(({ name }) => name)).toContain("AliExpress");
  });

  it.each([
    ["free", 3],
    ["pro", 7],
    ["max", 10],
  ] as const)("%s: Tavily searches in all, stores plus customer voice, come to %i", async (plan, total) => {
    await scan(plan);
    await runReviews("ice roller", DATA_LIMITS[plan].tavilySearches);
    expect(seen.tavily).toHaveLength(total);
  });
});
