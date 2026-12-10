import "server-only";
import { z } from "zod";
import { runActor } from "./apify";
import { cachedList } from "./cache";
import { competitorSchema, type Competitor } from "./schemas/report";

const MAX_PRODUCTS = 8;
const MAX_REVIEWS_PER_KIND = 10;

const productSchema = z.object({
  title: z.string(),
  url: z.string(),
  price: z.object({ value: z.number() }).nullish(),
  stars: z.number().nullish(),
  reviewsCount: z.number().nullish(),
  bestsellerRanks: z.array(z.object({ rank: z.number(), category: z.string() })).nullish(),
});

export function searchAmazon(query: string): Promise<Competitor[]> {
  return cachedList({
    source: "amazon-products",
    input: { query },
    schema: competitorSchema,
    fetcher: async () => {
      const products = await runActor({
        actor: "junglee~amazon-crawler",
        input: {
          categoryOrProductUrls: [{ url: `https://www.amazon.com/s?k=${encodeURIComponent(query)}` }],
          maxItemsPerStartUrl: MAX_PRODUCTS,
          maxSearchPagesPerStartUrl: 1,
          // The quick mode leaves out links and best-seller rank.
          scrapeProductDetails: true,
        },
        itemSchema: productSchema,
        seconds: 35,
        memoryMb: 4096,
      });
      return products.flatMap(toCompetitor);
    },
  });
}

function toCompetitor(product: z.infer<typeof productSchema>): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: product.title,
    store: "Amazon",
    price: product.price?.value,
    rating: product.stars ?? null,
    reviewCount: product.reviewsCount ?? null,
    link: product.url,
    marketplace: "Amazon",
    // Ranks run from broad to narrow. The narrowest says the most.
    bestSellerRank: product.bestsellerRanks?.at(-1) ?? null,
  });
  return parsed.success ? [parsed.data] : [];
}

const reviewSchema = z.object({
  reviewTitle: z.string().nullish(),
  reviewDescription: z.string(),
  ratingScore: z.coerce.number(),
  reviewUrl: z.string().nullish(),
});

const amazonReviewSchema = z.object({ text: z.string(), url: z.string().nullable() });
export type AmazonReview = z.infer<typeof amazonReviewSchema>;

/** The most helpful reviews of one kind. Unfiltered, Amazon returns almost only praise. */
export function fetchAmazonReviews(productUrls: string[], kind: "critical" | "positive"): Promise<AmazonReview[]> {
  return cachedList({
    source: "amazon-reviews",
    fixture: `amazon-reviews-${kind}`,
    input: { productUrls, kind },
    schema: amazonReviewSchema,
    fetcher: async () => {
      const reviews = await runActor({
        actor: "junglee~amazon-reviews-scraper",
        input: {
          productUrls: productUrls.map((url) => ({ url })),
          maxReviews: MAX_REVIEWS_PER_KIND,
          sort: "helpful",
          filterByRatings: [kind],
        },
        itemSchema: reviewSchema,
        seconds: 30,
        memoryMb: 1024,
      });
      return reviews.map((review) => ({
        text: [`${review.ratingScore} stars.`, review.reviewTitle, review.reviewDescription].filter(Boolean).join(" "),
        url: review.reviewUrl ?? null,
      }));
    },
  });
}
