import "server-only";
import { z } from "zod";
import { runActor, type OnCost } from "./apify";
import { cachedList, normaliseQuery } from "./cache";
import { competitorSchema, type Competitor } from "./schemas/report";

const MAX_PRODUCTS = 5;

const productSchema = z.object({
  title: z.string(),
  url: z.string(),
  thumbnailImage: z.string().nullish().catch(null),
  price: z.object({ value: z.number(), currency: z.literal("USD") }),
  stars: z.number().nullish(),
  reviewsCount: z.number().nullish(),
});

/** Amazon's top search results, without opening product pages. */
export function searchAmazon(query: string, onCost: OnCost): Promise<Competitor[]> {
  return cachedList({
    source: "amazon-products",
    input: { query: normaliseQuery(query) },
    schema: competitorSchema,
    fetcher: async () => {
      const products = await runActor({
        actor: "alfalfa~amazon-product-scraper",
        input: { keywords: [query], domain: "amazon.com", maxItems: MAX_PRODUCTS, scrapeDetails: false },
        itemSchema: productSchema,
        seconds: 35,
        memoryMb: 512,
        maxCostUsd: 0.05,
        onCost,
      });
      return products.flatMap(toCompetitor);
    },
  });
}

function toCompetitor(product: z.infer<typeof productSchema>): Competitor[] {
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
