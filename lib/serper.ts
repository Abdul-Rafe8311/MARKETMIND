import "server-only";
import { z } from "zod";
import { cachedList } from "./cache";
import type { Country, CurrencyCode } from "./countries";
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

/** Google Shopping for one country: its own prices, in its own currency. */
export function searchGoogleShopping(query: string, country: Country): Promise<Competitor[]> {
  return cachedList({
    source: "google-shopping",
    input: { query, country: country.code },
    schema: competitorSchema,
    fetcher: () => fetchListings(query, country),
  });
}

/** Today's prices, never from the cache. */
export function searchGoogleShoppingNow(query: string, country: Country): Promise<Competitor[]> {
  return withFixture({
    name: "google-shopping",
    schema: competitorSchema.array(),
    live: () => fetchListings(query, country),
  });
}

async function fetchListings(query: string, { gl, hl, currency }: Country): Promise<Competitor[]> {
  const data = await fetchJson({
    url: "https://google.serper.dev/shopping",
    method: "POST",
    headers: { "X-API-KEY": serverEnv("SERPER_API_KEY") },
    body: { q: query, gl, hl },
    schema: responseSchema,
    timeoutMs: 15_000,
  });
  return data.shopping.flatMap((item) => toCompetitor(item, currency));
}

/** How each currency is written in a Google Shopping price. A dollar sign alone is only trusted for the dollar currencies. */
const SIGNS: Record<CurrencyCode, RegExp> = {
  USD: /(?<![A-Za-z])\$|US\$|USD/,
  GBP: /£|GBP/,
  CAD: /(?<![A-Za-z])\$|CA\$|C\$|CAD/,
  AUD: /(?<![A-Za-z])\$|AU\$|A\$|AUD/,
  EUR: /€|EUR/,
  AED: /AED|د\.إ/,
  SAR: /SAR|SR\b|ر\.س/,
  PKR: /PKR|Rs\.?/,
  INR: /₹|INR|Rs\.?/,
  BDT: /৳|BDT|Tk\.?/,
  TRY: /₺|TRY|TL\b/,
  BRL: /R\$|BRL/,
  MXN: /(?<![A-Za-z])\$|MX\$|MXN/,
  JPY: /[¥￥円]|JPY/,
  SGD: /(?<![A-Za-z])\$|S\$|SGD/,
};

const AMOUNT = /\d{1,3}(?:[\s\u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)*/;

/**
 * Reads the first amount in a price written in `currency`, so "$1,299.00 now" becomes 1299.
 * A price in any other currency gives null, so two currencies never end up in one report.
 */
export function parsePrice(price: string, currency: CurrencyCode = "USD"): number | null {
  if (!SIGNS[currency].test(price)) return null;
  const written = price.match(AMOUNT)?.[0];
  return written ? readAmount(written.replace(/[\s\u00a0\u202f]/g, "")) : null;
}

/** "1,299.00", "1.299,00" and "12,99" all mean what a shopper there means. */
function readAmount(written: string): number {
  const lastDot = written.lastIndexOf(".");
  const lastComma = written.lastIndexOf(",");
  const separators = (written.match(/[.,]/g) ?? []).length;
  const last = Math.max(lastDot, lastComma);
  if (last === -1) return Number(written);
  const decimals = written.length - last - 1;
  const isDecimal = lastDot !== -1 && lastComma !== -1 ? true : separators === 1 && decimals !== 3;
  if (!isDecimal) return Number(written.replace(/[.,]/g, ""));
  return Number(`${written.slice(0, last).replace(/[.,]/g, "")}.${written.slice(last + 1)}`);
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

function toCompetitor(item: ShoppingResult, currency: CurrencyCode): Competitor[] {
  const parsed = competitorSchema.safeParse({
    name: item.title,
    store: item.source ?? "Unknown store",
    price: parsePrice(item.price ?? "", currency),
    rating: item.rating ?? null,
    reviewCount: item.ratingCount ?? null,
    link: item.link,
    marketplace: marketplaceOf(item.source ?? ""),
    bestSellerRank: null,
    image: item.imageUrl,
  });
  return parsed.success ? [parsed.data] : [];
}
