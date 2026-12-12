import { beforeEach, describe, expect, it, vi } from "vitest";
import { DATA_LIMITS } from "@/lib/plans";
import { countryOf } from "@/lib/countries";
import { searchAmazon } from "@/lib/amazon";
import { normaliseQuery } from "@/lib/cache";
import { saveReportCost } from "@/lib/report-cost";
import { scanMarketplaces } from "@/agents/sources";
import { searchTikTok } from "@/lib/tiktok";

const db = vi.hoisted(() => {
  // The fixtures module reads this once, when it loads, so a MOCK_MODE left in the shell must be cleared first.
  process.env.MOCK_MODE = "";
  return { cache: new Map<string, unknown>(), costs: [] as unknown[] };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => {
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
        insert: async (row: unknown) => {
          if (table === "report_costs") db.costs.push(row);
          return { error: null };
        },
      };
      return query;
    },
  }),
}));

const PRODUCT = { title: "Ice Roller", url: "https://www.amazon.com/dp/B1", price: { value: 12, currency: "USD" }, stars: 4.5, reviewsCount: 90 };

/** Stands in for Apify. Every other service is down. Returns the actor runs it was asked for. */
function fakeApify({ spent, items = [PRODUCT] }: { spent: number | null; items?: unknown[] }) {
  const runs: { url: string; input: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const reply = (data: unknown) => new Response(JSON.stringify(data));
    if (url.includes("/users/me/limits") && spent !== null) return reply({ data: { current: { monthlyUsageUsd: spent } } });
    if (url.includes("/acts/")) runs.push({ url, input: JSON.parse(String(init?.body)) });
    if (url.includes("/runs?") || url.includes("/actor-runs/")) {
      return reply({ data: { id: "run", defaultDatasetId: "set", usageTotalUsd: 0.0014 } });
    }
    if (url.includes("/datasets/")) return reply(items);
    return new Response("down", { status: 503 });
  });
  return runs;
}

beforeEach(() => {
  db.cache.clear();
  db.costs.length = 0;
  vi.stubEnv("MOCK_MODE", "");
  vi.stubEnv("APIFY_TOKEN", "test");
  vi.stubEnv("SERPER_API_KEY", "test");
  vi.stubEnv("TAVILY_API_KEY", "test");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const noCost = () => {};
const US = countryOf("WW");
const scan = (withSuppliers: boolean) => scanMarketplaces("ice roller", null, { limits: withSuppliers ? DATA_LIMITS.max : DATA_LIMITS.free, country: US, onScan: () => {}, onCost: noCost });

describe("Apify spending", () => {
  it("asks Amazon for five products and no product pages", async () => {
    const runs = fakeApify({ spent: 1 });
    expect(await searchAmazon("ice roller", noCost, US, 5)).toMatchObject([{ price: 12, reviewCount: 90, marketplace: "Amazon" }]);
    expect(runs[0].input).toMatchObject({ maxItems: 5, scrapeDetails: false });
  });

  it("asks TikTok for five videos", async () => {
    const runs = fakeApify({ spent: 1, items: [{ playCount: 5, createTimeISO: "2026-12-01" }] });
    await searchTikTok("ice roller", noCost, 5);
    expect(runs[0].input).toMatchObject({ resultsPerPage: 5 });
  });

  it("runs once for the same product, however it is typed", async () => {
    const runs = fakeApify({ spent: 1 });
    await searchAmazon("Ice Roller", noCost, US, 5);
    await searchAmazon("  ice  roller! ", noCost, US, 5);
    expect(runs).toHaveLength(1);
  });

  it("uses the cache even over the cap", async () => {
    fakeApify({ spent: 1 });
    await searchAmazon("ice roller", noCost, US, 5);
    fakeApify({ spent: 9 });
    expect(await searchAmazon("ice roller", noCost, US, 5)).toHaveLength(1);
  });

  it("runs at the cap, but not above it", async () => {
    expect(await (fakeApify({ spent: 7 }), searchAmazon("a one", noCost, US, 5))).toHaveLength(1);
    const runs = fakeApify({ spent: 7.01 });
    await expect(searchAmazon("a two", noCost, US, 5)).rejects.toThrow("cap");
    expect(runs).toHaveLength(0);
  });

  it("spends nothing when the bill can't be read", async () => {
    const runs = fakeApify({ spent: null });
    await expect(searchAmazon("ice roller", noCost, US, 5)).rejects.toThrow();
    expect(runs).toHaveLength(0);
  });

  it("says Amazon is unavailable over the cap, without failing", async () => {
    fakeApify({ spent: 8 });
    const { scans, notes } = await scan(false);
    expect(scans.find(({ name }) => name === "Amazon")?.status).toBe("unavailable");
    expect(notes).toContain("Amazon data unavailable.");
  });

  it("checks AliExpress for Max users only", async () => {
    const usesAliExpress = (runs: { url: string }[]) => runs.some(({ url }) => url.includes("aliexpress"));
    const others = fakeApify({ spent: 1 });
    expect((await scan(false)).scans.some(({ name }) => name === "AliExpress")).toBe(false);
    expect(usesAliExpress(others)).toBe(false);

    const max = fakeApify({ spent: 1 });
    expect((await scan(true)).scans.some(({ name }) => name === "AliExpress")).toBe(true);
    expect(usesAliExpress(max)).toBe(true);
  });

  it("records what a report cost", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    fakeApify({ spent: 1 });
    const costs: { actor: string; usd: number }[] = [];
    await searchAmazon("ice roller", (cost) => costs.push(cost), US, 5);
    await saveReportCost("report-1", costs);
    expect(db.costs).toEqual([{ report_id: "report-1", apify_usd: 0.0014, runs: costs }]);
    expect(log.mock.calls[0][0]).toContain("$0.0014");
  });
});

describe("cache keys", () => {
  it("ignores case, spacing and punctuation, but not other alphabets", () => {
    expect(normaliseQuery(" Ice-Roller!! ")).toBe("ice roller");
    expect(normaliseQuery("Café 冰")).toBe("café 冰");
  });
});
