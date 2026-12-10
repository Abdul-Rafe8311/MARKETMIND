import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import { serverEnv } from "./env";
import { withFixture } from "./fixtures";
import { fetchJson } from "./http";
import { competitorSchema, type Competitor, type Marketplace } from "./schemas/report";

const responseSchema = z.object({
  shopping: z
    .array(
      z.object({
        title: z.string(),
        source: z.string().nullish(),
        link: z.string().nullish(),
        imageUrl: z.string().nullish(),
        price: z.string().nullish(),
        rating: z.number().nullish(),
        ratingCount: z.number().nullish(),
      }),
    )
    .default([]),
});
type ShoppingResult = z.infer<typeof responseSchema>["shopping"][number];

export function searchGoogleShopping(query: string): Promise<Competitor[]> {
  return cachedList({
    source: "google-shopping",
    input: { query },
    schema: competitorSchema,
    fetcher: () => fetchListings(query),
  });
}

/** Today's prices, never from the cache. */
export function searchGoogleShoppingNow(query: string): Promise<Competitor[]> {
  return withFixture({
    name: "google-shopping",
    schema: competitorSchema.array(),
    live: () => fetchListings(query),
  });
}

async function fetchListings(query: string): Promise<Competitor[]> {
  const data = await fetchJson({
    url: "https://google.serper.dev/shopping",
    method: "POST",
    headers: { "X-API-KEY": serverEnv("SERPER_API_KEY") },
    body: { q: query, gl: "us", hl: "en" },
    schema: responseSchema,
    timeoutMs: 15_000,
  });
  return data.shopping.flatMap(toCompetitor);
}

/** Reads the first dollar amount, so "$1,299.00 now" becomes 1299. */
export function parsePrice(price: string): number | null {
  const amount = price.match(/\$\s*([\d,]+(?:\.\d+)?)/)?.[1];
  return amount ? Number(amount.replaceAll(",", "")) : null;
}

const MARKETPLACE_PREFIXES: [prefix: string, marketplace: Marketplace][] = [
  ["amazon", "Amazon"],
  ["walmart", "Walmart"],
  ["ebay", "eBay"],
  ["target", "Target"],
  ["etsy", "Etsy"],
];

/** Google names sellers like "Walmart - SomeSeller", so the first word decides. */
export function marketplaceOf(seller: string): Marketplace {
  const name = seller.toLowerCase();
  const match = MARKETPLACE_PREFIXES.find(([prefix]) => new RegExp(`^${prefix}\\b`).test(name));
  return match?.[1] ?? "Other";
}

function toCompetitor(item: ShoppingResult): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: item.title,
    store: item.source ?? "Unknown store",
    price: parsePrice(item.price ?? ""),
    rating: item.rating ?? null,
    reviewCount: item.ratingCount ?? null,
    link: item.link,
    marketplace: marketplaceOf(item.source ?? ""),
    bestSellerRank: null,
    image: item.imageUrl,
  });
  return parsed.success ? [parsed.data] : [];
}
