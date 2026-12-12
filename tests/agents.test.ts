import { describe, expect, it } from "vitest";
import { dedupe, measureMarket, pickShown } from "@/agents/competitors";
import { groundTheme } from "@/agents/reviews";
import { nameFromLink, parseLink } from "@/agents/search";
import { describeFailures } from "@/agents/sources";
import { estimateMargin, verdictFor } from "@/agents/strategist";
import { safeNextPath } from "@/lib/paths";
import { competitorSchema, type Competitor } from "@/lib/schemas/report";
import type { Plan } from "@/lib/supabase/types";
import { effectivePlan, includesPlan, manualPlan, monthlyLimit, reportsLeft, unlockingPlan } from "@/lib/plans";
import { pdfText } from "@/lib/pdf-text";
import { describePriceChange } from "@/lib/price-change";
import { formatPrice } from "@/lib/utils";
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

  it("counts colours that share their reviews once", () => {
    const black = competitor({ name: "Ninja Blast, Black", reviewCount: 14744 });
    const lemon = competitor({ name: "Ninja Blast, Lemon", reviewCount: 14744, price: 12 });
    expect(dedupe([black, lemon])).toEqual([black]);
  });

  it("keeps different products with the same few reviews", () => {
    expect(dedupe([competitor({ reviewCount: 12 }), competitor({ name: "Gua Sha", reviewCount: 12 })])).toHaveLength(2);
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

  it.each([
    ["12,99 €", "EUR", 12.99],
    ["1.299,00 €", "EUR", 1299],
    ["1 299,00 €", "EUR", 1299],
    ["£9.99", "GBP", 9.99],
    ["₹1,299.00", "INR", 1299],
    ["PKR 2,500", "PKR", 2500],
    ["AED 45.00", "AED", 45],
    ["R$ 59,90", "BRL", 59.9],
    ["¥1,980", "JPY", 1980],
    ["CA$24.99", "CAD", 24.99],
    ["$24.99", "CAD", 24.99],
    ["₺299,99", "TRY", 299.99],
  ] as const)("reads %s as %s", (price, currency, amount) => expect(parsePrice(price, currency)).toBe(amount));

  it("ignores a price in another currency", () => {
    expect(parsePrice("£9.99", "EUR")).toBeNull();
    expect(parsePrice("CA$24.99", "USD")).toBeNull();
  });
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
  const now = Date.parse("2026-12-10");
  const left = (plan: Plan, reports_used: number, quota_resets_at = "2027-01-01") =>
    reportsLeft({ plan, reports_used, bonus_reports: 0, quota_resets_at }, now);

  it.each<[Plan, number, number]>([
    ["free", 0, 3],
    ["free", 3, 0],
    ["pro", 5, 15],
    ["max", 10, 40],
    ["free", 20, 0],
  ])("%s after %i reports has %i left", (plan, used, expected) => expect(left(plan, used)).toBe(expected));

  it("gives every report back once the month is over", () => {
    expect(left("free", 3, "2026-12-09")).toBe(3);
    expect(left("pro", 20, "2026-12-09")).toBe(20);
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

describe("price watch", () => {
  const checks = (...prices: number[]) => prices.map((median_price) => ({ median_price }));

  it.each([
    [checks(), "First check coming up"],
    [checks(20), "Median $20.00"],
    [checks(20, 20), "Median $20.00, no change"],
    [checks(20, 30, 18), "Median $18.00, down $2.00 since you started"],
    [checks(20, 21.5), "Median $21.50, up $1.50 since you started"],
  ])("%j reads as %s", (snapshots, words) => expect(describePriceChange(snapshots, (price) => formatPrice(price))).toBe(words));
});

describe("PDF text", () => {
  it("swaps or drops what the font can't draw", () => {
    expect(pdfText("under\u2011arm \u201cpain\u201d \u{1F600} $5\u202f$6")).toBe("under-arm \u201cpain\u201d $5 $6");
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
  it.each(["127.0.0.1", "localhost", "169.254.169.254", "db.internal", "printer.local", "[::1]"])("refuses to contact %s", (host) =>
    expect(isPublicHost(host)).toBe(false),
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

describe("plans set by hand", () => {
  const now = Date.parse("2026-12-10");
  const base = { plan: "free" as Plan, plan_override: null, plan_override_until: null };

  it("an override beats Stripe's plan until it ends", () => {
    expect(effectivePlan(base, now)).toBe("free");
    expect(effectivePlan({ ...base, plan_override: "max" }, now)).toBe("max");
    expect(effectivePlan({ ...base, plan_override: "max", plan_override_until: "2027-01-01T00:00:00Z" }, now)).toBe("max");
    expect(effectivePlan({ ...base, plan_override: "max", plan_override_until: "2026-12-01T00:00:00Z" }, now)).toBe("free");
  });

  it("an override can lower a plan too", () => {
    expect(effectivePlan({ plan: "max", plan_override: "free", plan_override_until: null }, now)).toBe("free");
  });

  it("extra reports add to this month's limit and end with the month", () => {
    const quota = { plan: "pro" as Plan, reports_used: 20, bonus_reports: 5, quota_resets_at: "2027-01-01" };
    expect(monthlyLimit(quota, now)).toBe(25);
    expect(reportsLeft(quota, now)).toBe(5);
    expect(reportsLeft({ ...quota, quota_resets_at: "2026-12-01" }, now)).toBe(20);
  });

  it("knows when a plan was set by hand", () => {
    expect(manualPlan(base, now)).toBeNull();
    expect(manualPlan({ ...base, plan_override: "pro" }, now)).toEqual({ until: null });
    expect(manualPlan({ ...base, plan_override: "pro", plan_override_until: "2026-12-01T00:00:00Z" }, now)).toBeNull();
  });
});
