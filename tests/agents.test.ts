import { describe, expect, it } from "vitest";
import { dedupe, measureMarket } from "@/agents/competitors";
import { groundTheme } from "@/agents/reviews";
import { nameFromLink, parseLink } from "@/agents/search";
import { verdictFor } from "@/agents/strategist";
import { safeNextPath } from "@/lib/paths";
import { competitorSchema, type Competitor } from "@/lib/schemas/report";
import { parsePrice } from "@/lib/serper";
import { isPublicHost, matchesQuery } from "@/lib/shopify";

const competitor = (changes: Partial<Competitor> = {}): Competitor => ({
  name: "Ice Roller",
  store: "Amazon",
  price: 10,
  rating: 4.5,
  reviewCount: 100,
  link: "https://amazon.com/dp/1",
  source: "Amazon",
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
