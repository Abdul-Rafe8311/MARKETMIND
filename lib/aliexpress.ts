import "server-only";
import { z } from "zod";
import { runActor, type OnCost } from "./apify";
import { cachedList, normaliseQuery } from "./cache";
import { supplierOfferSchema, type SupplierOffer } from "./schemas/agents";

// The actor also returns units sold. MarketMind never reports sales, so it is left out.
const itemSchema = z.object({
  title: z.string(),
  sale_price: z.number().positive(),
  sale_price_currency: z.literal("USD"),
});

/** What suppliers charge, before shipping. */
export function searchAliExpress(query: string, onCost: OnCost, count: number): Promise<SupplierOffer[]> {
  return cachedList({
    source: "aliexpress",
    input: { query: normaliseQuery(query), items: count },
    schema: supplierOfferSchema,
    fetcher: async () => {
      const items = await runActor({
        actor: "thirdwatch~aliexpress-product-scraper",
        input: { queries: [query], maxResults: count, country: "US" },
        itemSchema,
        seconds: 30,
        memoryMb: 256,
        maxCostUsd: 0.1,
        onCost,
      });
      return items.map((item) => ({ name: item.title, price: item.sale_price }));
    },
  });
}
