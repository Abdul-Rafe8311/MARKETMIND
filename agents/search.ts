import { ask } from "@/lib/ai";
import type { Country } from "@/lib/countries";
import { NoCompetitorsError } from "./errors";
import { searchGoogleShopping } from "@/lib/serper";
import { productAnswerSchema, type SearchOutput } from "@/lib/schemas/agents";
import { readPage } from "@/lib/tavily";
import { scanMarketplaces, type ScanOptions } from "./sources";

export type SearchOptions = ScanOptions & { onProduct: (product: string) => void };

/** Works out what the product is, then searches for it everywhere we look. */
export async function runSearch(query: string, options: SearchOptions): Promise<SearchOutput> {
  const link = parseLink(query);
  if (!link) await requireListings(query, options.country);
  const product = await identifyProduct(query, link);
  options.onProduct(product);
  return { product, ...(await scanMarketplaces(product, link, options)) };
}

/**
 * The cheapest search first: Google Shopping alone. If it finds nothing for what was typed, stop before
 * any Apify, Tavily or Groq call is paid for. Its answer is cached, so the full search below reuses it.
 */
async function requireListings(query: string, country: Country): Promise<void> {
  const listings = await searchGoogleShopping(query, country).catch(() => null);
  // A failed lookup says nothing about the market, so only an empty answer stops the report.
  if (listings?.length === 0) throw new NoCompetitorsError(`No competitors found for "${query}"`);
}

export function parseLink(query: string): URL | null {
  if (!/^(https?:\/\/|www\.)\S+$/i.test(query)) return null;
  try {
    return new URL(query.startsWith("www.") ? `https://${query}` : query);
  } catch {
    return null;
  }
}

/** Readable words from a product link, for when the page itself can't be read. */
export function nameFromLink(link: URL): string {
  const slugs = link.pathname.split("/").map((part) => part.replace(/\.html?$/, ""));
  const longest = slugs.reduce((best, slug) => (slug.length > best.length ? slug : best), "");
  return longest.replace(/[-_+]+/g, " ").trim() || link.hostname;
}

async function identifyProduct(query: string, link: URL | null): Promise<string> {
  const fallback = link ? nameFromLink(link) : query;
  const pageText = link ? await readPage(link.href).catch(() => null) : null;
  try {
    const { product } = await ask({
      name: "product",
      model: "fast",
      schema: productAnswerSchema,
      task: "Name the product a seller is researching. Drop brand names, sizes and marketing words unless they define the product.",
      data: pageText ? `${fallback}\n\n${pageText.slice(0, 3000)}` : fallback,
    });
    return product.trim() || fallback;
  } catch {
    return fallback;
  }
}
