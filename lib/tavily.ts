import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import { serverEnv } from "./env";
import { fetchJson } from "./http";

const pageSchema = z.object({ url: z.url(), content: z.string() });
export type WebPage = z.infer<typeof pageSchema>;

const searchResponseSchema = z.object({ results: z.array(pageSchema) });
const extractResponseSchema = z.object({
  results: z.array(z.object({ url: z.string(), raw_content: z.string().nullable() })),
});

type SearchOptions = {
  purpose: "stores" | "reddit" | "reviews";
  query: string;
  maxResults: number;
  includeDomains?: string[];
  excludeDomains?: string[];
};

export function searchWeb({ purpose, query, maxResults, includeDomains = [], excludeDomains = [] }: SearchOptions) {
  return cachedList<WebPage>({
    source: "tavily-search",
    fixture: `tavily-${purpose}`,
    input: { query, maxResults, includeDomains, excludeDomains },
    schema: pageSchema,
    fetcher: async () => {
      const data = await fetchJson({
        url: "https://api.tavily.com/search",
        method: "POST",
        token: serverEnv("TAVILY_API_KEY"),
        body: {
          query,
          max_results: maxResults,
          include_domains: includeDomains,
          exclude_domains: excludeDomains,
        },
        schema: searchResponseSchema,
        timeoutMs: 12_000,
      });
      return data.results.map(({ url, content }) => ({ url, content }));
    },
  });
}

/** Reads one page through Tavily, so this server never opens a user's link itself. */
export async function readPage(url: string): Promise<string | null> {
  const pages = await cachedList<WebPage>({
    source: "tavily-extract",
    input: { url },
    schema: pageSchema,
    fetcher: async () => {
      const data = await fetchJson({
        url: "https://api.tavily.com/extract",
        method: "POST",
        token: serverEnv("TAVILY_API_KEY"),
        body: { urls: [url] },
        schema: extractResponseSchema,
        timeoutMs: 12_000,
      });
      return data.results.flatMap((page) => (page.raw_content ? [{ url, content: page.raw_content }] : []));
    },
  });
  return pages[0]?.content ?? null;
}
