import "server-only";
import { z } from "zod";
import { runActor, type OnCost } from "./apify";
import { cachedList, normaliseQuery } from "./cache";
import type { Country, CurrencyCode } from "./countries";
import { competitorSchema, type Competitor } from "./schemas/report";

const MAX_PRODUCTS = 5;

const productSchema = z.object({
  title: z.string(),
  url: z.string(),
  thumbnailImage: z.string().nullish().catch(null),
  price: z.object({ value: z.number(), currency: z.string() }),
  stars: z.number().nullish(),
  reviewsCount: z.number().nullish(),
});

/**
 * Amazon's top search results in one country's store, without opening product pages. The actor prices
 * them as a shopper there sees them, in that store's currency. The country must have a store.
 */
export async function searchAmazon(query: string, onCost: OnCost, { code, amazonDomain, currency }: Country): Promise<Competitor[]> {
  if (!amazonDomain) throw new Error(`No Amazon store for ${code}`);
  return cachedList({
    source: "amazon-products",
    input: { query: normaliseQuery(query), country: code },
    schema: competitorSchema,
    fetcher: async () => {
      const products = await runActor({
        actor: "alfalfa~amazon-product-scraper",
        input: { keywords: [query], domain: amazonDomain, maxItems: MAX_PRODUCTS, scrapeDetails: false },
        itemSchema: productSchema,
        seconds: 35,
        memoryMb: 512,
        maxCostUsd: 0.05,
        onCost,
      });
      return products.flatMap((product) => toCompetitor(product, currency));
    },
  });
}

/** Anything priced in another currency is left out, so one report never mixes two. */
function toCompetitor(product: z.infer<typeof productSchema>, currency: CurrencyCode): Competitor[] {
  if (product.price.currency !== currency) return [];
  const parsed = competitorSchema.safeParse({
    name: product.title,
    store: "Amazon",
    price: product.price.value,
    rating: product.stars ?? null,
    reviewCount: product.reviewsCount ?? null,
    link: product.url,
    marketplace: "Amazon",
    // Only product pages have it, and they cost extra.
    bestSellerRank: null,
    image: product.thumbnailImage,
  });
  return parsed.success ? [parsed.data] : [];
}
