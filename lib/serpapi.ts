import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import { serverEnv } from "./env";
import { fetchJson } from "./http";
import { competitorSchema, type Competitor } from "./schemas/report";

const responseSchema = z.object({
  shopping_results: z
    .array(
      z.object({
        title: z.string(),
        source: z.string().optional(),
        extracted_price: z.number().optional(),
        rating: z.number().optional(),
        reviews: z.number().optional(),
        product_link: z.string().optional(),
        link: z.string().optional(),
      }),
    )
    .default([]),
});
type ShoppingResult = z.infer<typeof responseSchema>["shopping_results"][number];

export function searchGoogleShopping(query: string): Promise<Competitor[]> {
  return cachedList({
    source: "google-shopping",
    input: { query },
    schema: competitorSchema,
    fetcher: async () => {
      const params = new URLSearchParams({
        engine: "google_shopping",
        q: query,
        gl: "us",
        hl: "en",
        api_key: serverEnv("SERPAPI_KEY"),
      });
      const data = await fetchJson({
        url: `https://serpapi.com/search?${params}`,
        schema: responseSchema,
        timeoutMs: 15_000,
      });
      return data.shopping_results.flatMap(toCompetitor);
    },
  });
}

function toCompetitor(item: ShoppingResult): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: item.title,
    store: item.source ?? "Unknown store",
    price: item.extracted_price,
    rating: item.rating ?? null,
    reviewCount: item.reviews ?? null,
    link: item.link ?? item.product_link,
    source: "Google Shopping",
  });
  return parsed.success ? [parsed.data] : [];
}
