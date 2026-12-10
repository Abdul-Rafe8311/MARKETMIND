import "server-only";
import { z } from "zod";
import { runActor } from "./apify";
import { cachedList } from "./cache";
import { supplierOfferSchema, type SupplierOffer } from "./schemas/agents";

// The actor also returns units sold. MarketMind never reports sales, so it is left out.
const itemSchema = z.object({
  title: z.string(),
  sale_price: z.number().positive(),
  sale_price_currency: z.literal("USD"),
});

/** What suppliers charge, before shipping. */
export function searchAliExpress(query: string): Promise<SupplierOffer[]> {
  return cachedList({
    source: "aliexpress",
    input: { query },
    schema: supplierOfferSchema,
    fetcher: async () => {
      const items = await runActor({
        actor: "thirdwatch~aliexpress-product-scraper",
        input: { queries: [query], maxResults: 10, country: "US" },
        itemSchema,
        seconds: 30,
        memoryMb: 256,
      });
      return items.map((item) => ({ name: item.title, price: item.sale_price }));
    },
  });
}
