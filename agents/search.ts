import { ask } from "@/lib/gemini";
import { productAnswerSchema, type SearchOutput } from "@/lib/schemas/agents";
import { searchGoogleShopping } from "@/lib/serpapi";
import { isPublicHost } from "@/lib/shopify";
import { readPage, searchWeb } from "@/lib/tavily";

const MARKETPLACES = ["amazon.com", "ebay.com", "walmart.com", "target.com", "etsy.com", "aliexpress.com", "temu.com"];
const NOT_STORES = [...MARKETPLACES, "youtube.com", "reddit.com", "facebook.com", "pinterest.com", "wikipedia.org"];
const MAX_STORES = 6;

/** Works out what the product is, then finds who sells it. */
export async function runSearch(query: string): Promise<SearchOutput> {
  const link = parseLink(query);
  const product = await identifyProduct(query, link);

  const [listings, stores] = await Promise.allSettled([
    searchGoogleShopping(product),
    searchWeb({ query: `buy ${product} online store`, maxResults: 10, excludeDomains: NOT_STORES }),
  ]);

  const storePages = stores.status === "fulfilled" ? stores.value.map((page) => page.url) : [];
  return {
    product,
    listings: listings.status === "fulfilled" ? listings.value : [],
    storeHosts: uniqueHosts(link ? [link.href, ...storePages] : storePages).slice(0, MAX_STORES),
    notes: listings.status === "fulfilled" ? [] : ["Google Shopping didn't respond, so some sellers are missing."],
  };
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

function uniqueHosts(urls: string[]): string[] {
  const hosts = urls.map((url) => new URL(url).hostname.toLowerCase());
  const isStore = (host: string) =>
    isPublicHost(host) && !NOT_STORES.some((domain) => host === domain || host.endsWith(`.${domain}`));
  return [...new Set(hosts)].filter(isStore);
}
