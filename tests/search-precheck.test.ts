import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  searchGoogleShopping: vi.fn(),
  ask: vi.fn(),
  readPage: vi.fn(),
  scanMarketplaces: vi.fn(),
}));

vi.mock("@/lib/serper", () => ({ searchGoogleShopping: mocks.searchGoogleShopping }));
vi.mock("@/lib/ai", () => ({ ask: mocks.ask }));
vi.mock("@/lib/tavily", () => ({ readPage: mocks.readPage }));
vi.mock("@/agents/sources", () => ({ scanMarketplaces: mocks.scanMarketplaces }));

import { NoCompetitorsError } from "@/agents/errors";
import { DATA_LIMITS } from "@/lib/plans";
import { countryOf } from "@/lib/countries";
import { runSearch } from "@/agents/search";

const options = { limits: DATA_LIMITS.free, country: countryOf("WW"), onScan: vi.fn(), onCost: vi.fn(), onProduct: vi.fn() };
const listing = { name: "Ice Roller", price: 10 };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ask.mockResolvedValue({ product: "ice roller" });
  mocks.scanMarketplaces.mockResolvedValue({ listings: [], suppliers: [], trend: null, scans: [], notes: [] });
});

describe("the cheap first search", () => {
  it("stops before any Groq, Tavily or Apify call when Google Shopping finds nothing", async () => {
    mocks.searchGoogleShopping.mockResolvedValue([]);
    await expect(runSearch("xqzvk jjwtp", options)).rejects.toBeInstanceOf(NoCompetitorsError);
    expect(mocks.ask).not.toHaveBeenCalled();
    expect(mocks.readPage).not.toHaveBeenCalled();
    expect(mocks.scanMarketplaces).not.toHaveBeenCalled();
  });

  it("carries on as before when it finds something", async () => {
    mocks.searchGoogleShopping.mockResolvedValue([listing]);
    const result = await runSearch("ice roller", options);
    expect(result.product).toBe("ice roller");
    expect(mocks.scanMarketplaces).toHaveBeenCalledOnce();
  });

  it("carries on as before when Google Shopping itself is down, because that says nothing about the market", async () => {
    mocks.searchGoogleShopping.mockRejectedValue(new Error("Serper responded 503"));
    expect((await runSearch("ice roller", options)).product).toBe("ice roller");
  });

  it("does not guess from a pasted link, whose words are not what a shopper searches", async () => {
    mocks.readPage.mockResolvedValue(null);
    await runSearch("https://example.com/dp/B08XYZ", options);
    expect(mocks.searchGoogleShopping).not.toHaveBeenCalled();
    expect(mocks.scanMarketplaces).toHaveBeenCalledOnce();
  });
});
