import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import { serverEnv } from "./env";
import { fetchJson } from "./http";
import { competitorSchema, type Competitor } from "./schemas/report";

const API = "https://api.apify.com/v2";
const PRODUCT_ACTOR = "junglee~amazon-crawler";
const REVIEW_ACTOR = "junglee~amazon-reviews-scraper";
const MAX_RUN_COST_USD = 0.25;

const runSchema = z.object({ data: z.object({ id: z.string(), defaultDatasetId: z.string() }) });
const anySchema = z.unknown();

const productItemSchema = z.object({
  title: z.string(),
  url: z.string(),
  price: z.object({ value: z.number() }).nullish(),
  stars: z.number().nullish(),
  reviewsCount: z.number().nullish(),
});

const reviewItemSchema = z.object({
  reviewTitle: z.string().nullish(),
  reviewDescription: z.string(),
  ratingScore: z.number().nullish(),
  reviewUrl: z.string().nullish(),
});

export const amazonReviewSchema = z.object({ text: z.string(), url: z.string().nullable() });
export type AmazonReview = z.infer<typeof amazonReviewSchema>;

/**
 * Runs an Apify actor for at most `seconds`, then returns whatever it has
 * collected so far. A slow scrape gives partial results instead of none.
 */
async function runActor<T>(actor: string, input: object, itemSchema: z.ZodType<T>, seconds: number): Promise<T[]> {
  const token = serverEnv("APIFY_TOKEN");
  const { data: run } = await fetchJson({
    url: `${API}/acts/${actor}/runs?timeout=${seconds}&maxTotalChargeUsd=${MAX_RUN_COST_USD}`,
    method: "POST",
    token,
    body: input,
    schema: runSchema,
    timeoutMs: 10_000,
  });
  await fetchJson({
    url: `${API}/actor-runs/${run.id}?waitForFinish=${seconds}`,
    token,
    schema: runSchema,
    timeoutMs: (seconds + 5) * 1000,
  });
  const items = await fetchJson({
    url: `${API}/datasets/${run.defaultDatasetId}/items?clean=true`,
    token,
    schema: z.array(anySchema),
    timeoutMs: 10_000,
  });
  return items.flatMap((item) => {
    const parsed = itemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function searchAmazon(query: string): Promise<Competitor[]> {
  return cachedList({
    source: "amazon-products",
    input: { query },
    schema: competitorSchema,
    fetcher: async () => {
      const items = await runActor(
        PRODUCT_ACTOR,
        {
          categoryOrProductUrls: [{ url: `https://www.amazon.com/s?k=${encodeURIComponent(query)}` }],
          maxItemsPerStartUrl: 20,
          maxSearchPagesPerStartUrl: 1,
          scrapeProductDetails: false,
        },
        productItemSchema,
        40,
      );
      return items.flatMap((item) => {
        const parsed = competitorSchema.safeParse({
          name: item.title,
          store: "Amazon",
          price: item.price?.value,
          rating: item.stars ?? null,
          reviewCount: item.reviewsCount ?? null,
          link: item.url,
          source: "Amazon",
        });
        return parsed.success ? [parsed.data] : [];
      });
    },
  });
}

export function fetchAmazonReviews(productUrls: string[]): Promise<AmazonReview[]> {
  return cachedList({
    source: "amazon-reviews",
    input: { productUrls },
    schema: amazonReviewSchema,
    fetcher: async () => {
      const items = await runActor(
        REVIEW_ACTOR,
        { productUrls: productUrls.map((url) => ({ url })), maxReviews: 25, sort: "helpful" },
        reviewItemSchema,
        30,
      );
      return items.map((item) => ({
        text: [item.ratingScore && `${item.ratingScore} stars.`, item.reviewTitle, item.reviewDescription]
          .filter(Boolean)
          .join(" "),
        url: item.reviewUrl ?? null,
      }));
    },
  });
}
