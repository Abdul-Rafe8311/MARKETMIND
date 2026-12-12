import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import type { Country } from "./countries";
import { fetchJson } from "./http";
import { assertPublicAddress } from "./net-guard";
import { competitorSchema, type Competitor } from "./schemas/report";

const productsSchema = z.object({
  products: z.array(
    z.object({
      title: z.string(),
      handle: z.string(),
      images: z.array(z.object({ src: z.string() })).default([]).catch([]),
      variants: z.array(z.object({ price: z.string() })),
    }),
  ),
});
const storeSchema = z.object({ currency: z.string() });
type ShopifyProduct = z.infer<typeof productsSchema>["products"][number];

/** A public domain name: no IP addresses, ports, credentials or internal names. */
const PUBLIC_HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const INTERNAL_SUFFIX = /\.(local|internal|localhost|home|lan|corp|arpa|test|invalid)$/;

export function isPublicHost(host: string): boolean {
  return PUBLIC_HOST.test(host) && !INTERNAL_SUFFIX.test(host);
}

/** Refuses anything but a plain https address on a public host, before it is fetched and after each redirect. */
export async function assertPublicUrl(url: URL): Promise<void> {
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || !isPublicHost(url.hostname)) {
    throw new Error(`${url.hostname} is not a public https address`);
  }
  await assertPublicAddress(url.hostname);
}

/** Finds a store's products that match the query. Throws if the host is not a Shopify store. */
export async function searchShopifyStore(host: string, query: string, { code, currency, gl }: Country): Promise<Competitor[]> {
  if (!isPublicHost(host)) return [];
  return cachedList({
    source: "shopify",
    fixture: `shopify-${host}`,
    input: { host, query, country: code },
    schema: competitorSchema,
    fetcher: async () => {
      const [store, { products }] = await Promise.all([
        fetchJson({ url: `https://${host}/meta.json`, schema: storeSchema, timeoutMs: 6_000, guard: assertPublicUrl }),
        fetchJson({
          // Without a country, stores price in the currency of wherever this server is.
          url: `https://${host}/products.json?limit=250&country=${gl.toUpperCase()}`,
          schema: productsSchema,
          timeoutMs: 6_000,
          guard: assertPublicUrl,
        }),
      ]);
      // Prices come without a currency, so a store in India would look 80 times too expensive.
      if (store.currency !== currency) return [];
      return products
        .filter((product) => matchesQuery(product.title, query))
        .slice(0, 3)
        .flatMap((product) => toCompetitor(host, product));
    },
  });
}

/** True when a title contains at least half of the query's meaningful words. */
export function matchesQuery(title: string, query: string): boolean {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  if (words.length === 0) return false;
  const lowerTitle = title.toLowerCase();
  const hits = words.filter((word) => lowerTitle.includes(word.replace(/s$/, "")));
  return hits.length >= Math.ceil(words.length / 2);
}

function toCompetitor(host: string, product: ShopifyProduct): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: product.title,
    store: host.replace(/^www\./, ""),
    price: Number(product.variants[0]?.price),
    rating: null,
    reviewCount: null,
    link: `https://${host}/products/${product.handle}`,
    marketplace: "Shopify",
    bestSellerRank: null,
    image: product.images[0]?.src,
  });
  return parsed.success ? [parsed.data] : [];
}
