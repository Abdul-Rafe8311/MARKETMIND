import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import { serverEnv } from "./env";
import { fetchJson } from "./http";
import { competitorSchema, type Competitor } from "./schemas/report";

const responseSchema = z.object({
  shopping: z
    .array(
      z.object({
        title: z.string(),
        source: z.string().nullish(),
        link: z.string().nullish(),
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
    fetcher: async () => {
      const data = await fetchJson({
        url: "https://google.serper.dev/shopping",
        method: "POST",
        headers: { "X-API-KEY": serverEnv("SERPER_API_KEY") },
        body: { q: query, gl: "us", hl: "en" },
        schema: responseSchema,
        timeoutMs: 15_000,
      });
      return data.shopping.flatMap(toCompetitor);
    },
  });
}

/** Reads the first dollar amount, so "$1,299.00 now" becomes 1299. */
export function parsePrice(price: string): number | null {
  const amount = price.match(/\$\s*([\d,]+(?:\.\d+)?)/)?.[1];
  return amount ? Number(amount.replaceAll(",", "")) : null;
}

function toCompetitor(item: ShoppingResult): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: item.title,
    store: item.source ?? "Unknown store",
    price: parsePrice(item.price ?? ""),
    rating: item.rating ?? null,
    reviewCount: item.ratingCount ?? null,
    link: item.link,
    source: "Google Shopping",
  });
  return parsed.success ? [parsed.data] : [];
}
