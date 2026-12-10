import { describe, expect, it } from "vitest";
import { dedupe, measureMarket, pickShown } from "@/agents/competitors";
import { groundTheme } from "@/agents/reviews";
import { nameFromLink, parseLink } from "@/agents/search";
import { describeFailures } from "@/agents/sources";
import { estimateMargin, verdictFor } from "@/agents/strategist";
import { safeNextPath } from "@/lib/paths";
import { competitorSchema, type Competitor } from "@/lib/schemas/report";
import { includesPlan, reportsLeft, unlockingPlan } from "@/lib/plans";
import { marketplaceOf, parsePrice } from "@/lib/serper";
import { isPublicHost, matchesQuery } from "@/lib/shopify";
import { measureTrend } from "@/lib/tiktok";
import { withTimeout } from "@/lib/with-timeout";

const competitor = (changes: Partial<Competitor> = {}): Competitor => ({
  name: "Ice Roller",
  store: "Amazon",
  price: 10,
  rating: 4.5,
  reviewCount: 100,
  link: "https://amazon.com/dp/1",
  marketplace: "Amazon",
  bestSellerRank: null,
  ...changes,
});

describe("market statistics", () => {
  it("takes the middle of an even number of prices", () => {
    const market = measureMarket([competitor({ price: 30 }), competitor({ price: 10 })]);
    expect(market).toEqual({ competitorCount: 2, minPrice: 10, medianPrice: 20, maxPrice: 30, reviewVolume: 200 });
  });

  it("counts the same listing once", () => {
    expect(dedupe([competitor(), competitor({ name: "ICE roller!" }), competitor({ store: "Target" })])).toHaveLength(2);
  });

  it("rejects links that could run code", () => {
    expect(competitorSchema.safeParse(competitor({ link: "javascript:alert(1)" })).success).toBe(false);
  });
});

describe("Google Shopping prices", () => {
  it.each([
    ["$12.99", 12.99],
    ["$1,299.00 now", 1299],
    ["€12.99", null],
    ["", null],
  ])("reads %s", (price, amount) => expect(parsePrice(price)).toBe(amount));
});

describe("marketplaces", () => {
  it.each([
    ["Walmart - CoolSeller", "Walmart"],
    ["eBay - seller123", "eBay"],
    ["Target", "Target"],
    ["Etsy - HandmadeByJo", "Etsy"],
    ["Amazon.com", "Amazon"],
    ["Targeted Skincare", "Other"],
  ])("files %s under %s", (seller, marketplace) => expect(marketplaceOf(seller)).toBe(marketplace));

  it("stops one marketplace filling the table", () => {
    const amazon = Array.from({ length: 12 }, (_, index) => competitor({ reviewCount: 1000 + index }));
    const shown = pickShown([...amazon, competitor({ marketplace: "Etsy", reviewCount: 1 })]);
    expect(shown).toHaveLength(10);
    expect(shown.some((item) => item.marketplace === "Etsy")).toBe(true);
  });

  it("names the sources that failed", () => {
    expect(describeFailures([{ name: "Amazon", status: "failed", count: 0 }])[0]).toContain("Amazon");
    expect(describeFailures([{ name: "Amazon", status: "empty", count: 0 }])).toEqual([]);
  });

  it("gives up on a source that stalls", async () => {
    await expect(withTimeout(new Promise(() => {}), 10)).rejects.toThrow("Took longer");
  });
});

describe("plans", () => {
  it("counts down each plan's reports", () => {
    expect([reportsLeft("free", 0), reportsLeft("pro", 5), reportsLeft("max", 100)]).toEqual([1, 15, 0]);
  });

  it("gives Max everything in Pro, but not the reverse", () => {
    expect(includesPlan("max", "pro")).toBe(true);
    expect(includesPlan("pro", "max")).toBe(false);
  });

  it("shows the unlocking notice only until the plan arrives", () => {
    expect(unlockingPlan("max", "pro")).toBe("max");
    expect(unlockingPlan("max", "max")).toBeNull();
    expect(unlockingPlan("anything", "free")).toBeNull();
  });
});

describe("profit margin", () => {
  it("uses a cautious supplier price, ignoring teasers", () => {
    expect(estimateMargin(20, [5, 1, 1, 9])).toEqual({ supplierCost: 5, profit: 15, percent: 75 });
  });

  it("shows a loss as a loss", () => expect(estimateMargin(4, [5])?.profit).toBe(-1));
  it("is left out without suppliers", () => expect(estimateMargin(20, [])).toBeNull());
});

describe("TikTok trend", () => {
  it("counts views and recent videos", () => {
    const videos = [
      { views: 100, postedAt: "2026-12-01T00:00:00Z" },
      { views: 50, postedAt: "2022-01-01T00:00:00Z" },
    ];
    expect(measureTrend(videos, Date.parse("2026-12-10"))).toEqual({ videoCount: 2, recentCount: 1, views: 150 });
  });
});

describe("verdict", () => {
  it.each([
    [100, "GO"],
    [70, "GO"],
    [69, "RISKY"],
    [40, "RISKY"],
    [39, "NO-GO"],
  ])("scores %i as %s", (score, verdict) => expect(verdictFor(score)).toBe(verdict));
});

describe("customer quotes", () => {
  const sources = [{ text: "It broke after two days — “never again”.", url: "https://reddit.com/r/x" }];
  const theme = { theme: "Breaks", detail: "Breaks quickly.", sourceId: 0 };

  it("keeps a quote that is in the source, whatever its punctuation", () => {
    expect(groundTheme({ ...theme, quote: 'two days - "never again"' }, sources).quote).not.toBeNull();
  });

  it("drops an invented quote and its link", () => {
    expect(groundTheme({ ...theme, quote: "caught fire" }, sources)).toMatchObject({ quote: null, sourceUrl: null });
  });

  it("drops a quote credited to a source that doesn't exist", () => {
    expect(groundTheme({ ...theme, quote: "It broke", sourceId: 7 }, sources).quote).toBeNull();
  });
});

describe("product links", () => {
  it("recognises links but not ordinary names", () => {
    expect(parseLink("https://store.com/products/ice-roller")).not.toBeNull();
    expect(parseLink("www.store.com/x")).not.toBeNull();
    expect(parseLink("ice roller")).toBeNull();
  });

  it("reads a name out of a link", () => {
    expect(nameFromLink(new URL("https://amazon.com/Cooling-Ice-Roller/dp/B0CWXNS552"))).toBe("Cooling Ice Roller");
  });
});

describe("store lookups", () => {
  it.each(["127.0.0.1", "localhost", "169.254.169.254", "db.internal", "printer.local", "[::1]"])(
    "refuses to contact %s",
    (host) => expect(isPublicHost(host)).toBe(false),
  );

  it("allows a public store", () => expect(isPublicHost("www.gymshark.com")).toBe(true));

  it("matches titles on most of the words", () => {
    expect(matchesQuery("Facial Ice Roller Pro", "ice rollers")).toBe(true);
    expect(matchesQuery("Yoga Mat", "ice roller")).toBe(false);
  });
});

describe("where sign-in returns to", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", null])("ignores %s", (target) =>
    expect(safeNextPath(target)).toBe("/dashboard"),
  );

  it("keeps a path on this site", () => expect(safeNextPath("/dashboard?q=ice")).toBe("/dashboard?q=ice"));
});
