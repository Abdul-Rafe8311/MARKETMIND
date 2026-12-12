import { searchAliExpress } from "@/lib/aliexpress";
import { searchAmazon } from "@/lib/amazon";
import { ApifyCapError, type OnCost } from "@/lib/apify";
import type { Country } from "@/lib/countries";
import { convertAmount } from "@/lib/currency";
import { getRates } from "@/lib/rates";
import type { SearchOutput, SupplierOffer } from "@/lib/schemas/agents";
import { SCANNED, type Competitor, type Scan, type ScanName } from "@/lib/schemas/report";
import { valueOr } from "@/lib/settled";
import { searchGoogleShopping } from "@/lib/serper";
import { isPublicHost, searchShopifyStore } from "@/lib/shopify";
import { searchWeb } from "@/lib/tavily";
import { measureTrend, searchTikTok } from "@/lib/tiktok";
import { withTimeout } from "@/lib/with-timeout";

const MARKETPLACE_SITES = ["amazon.com", "ebay.com", "walmart.com", "target.com", "etsy.com", "aliexpress.com", "temu.com"];
const NOT_STORES = [...MARKETPLACE_SITES, "youtube.com", "reddit.com", "facebook.com", "pinterest.com", "tiktok.com"];
// Country domains rarely sell in dollars, so for a dollar report they would waste a slot.
const DOLLAR_DOMAIN = /\.(com|co|shop|store|us|net|io)$/;
const MAX_STORES = 6;

const GOOGLE_LIMIT_MS = 15_000;
const APIFY_LIMIT_MS = 50_000;
const STORES_LIMIT_MS = 20_000;

export type ScanOptions = {
  /** Supplier prices feed the profit margin, which only Max users see. */
  withSuppliers: boolean;
  /** The market every price is found in. Its currency is the report's. */
  country: Country;
  onScan: (scans: Scan[]) => void;
  onCost: OnCost;
};

/** Searches every source at once. One that fails or stalls never stops the others. */
export async function scanMarketplaces(
  product: string,
  link: URL | null,
  { withSuppliers, country, onScan, onCost }: ScanOptions,
): Promise<Omit<SearchOutput, "product">> {
  const included = SCANNED.filter((name) => name !== "AliExpress" || withSuppliers);
  const scans = new Map<ScanName, Scan>(included.map((name) => [name, { name, status: "scanning", count: 0 }]));
  const snapshot = () => [...scans.values()];
  onScan(snapshot());

  async function scan<T>(
    names: ScanName[],
    search: Promise<T[]>,
    limitMs: number,
    isFrom: (item: T, name: ScanName) => boolean = () => true,
  ): Promise<T[]> {
    try {
      const items = await withTimeout(search, limitMs);
      for (const name of names) {
        const count = items.filter((item) => isFrom(item, name)).length;
        scans.set(name, { name, status: count > 0 ? "found" : "empty", count });
      }
      return items;
    } catch (error) {
      console.error(`${names.join(", ")} failed:`, error);
      const status = error instanceof ApifyCapError ? "unavailable" : "failed";
      for (const name of names) scans.set(name, { name, status, count: 0 });
      throw error;
    } finally {
      onScan(snapshot());
    }
  }

  const [google, amazon, stores, suppliers, videos] = await Promise.allSettled([
    scan(["Walmart", "eBay", "Target", "Etsy", "Other"], searchGoogleShopping(product, country), GOOGLE_LIMIT_MS, (item, name) => item.marketplace === name),
    scan(["Amazon"], searchAmazon(product, onCost, country), APIFY_LIMIT_MS),
    scan(["Shopify"], searchShopifyStores(product, link, country), STORES_LIMIT_MS),
    withSuppliers ? scan(["AliExpress"], searchAliExpress(product, onCost), APIFY_LIMIT_MS) : [],
    scan(["TikTok"], searchTikTok(product, onCost), APIFY_LIMIT_MS),
  ]);

  return {
    listings: [...valueOr(amazon), ...valueOr(stores), ...valueOr(google)],
    suppliers: await inCurrencyOf(country, valueOr(suppliers)),
    trend: measureTrend(valueOr(videos)),
    scans: snapshot(),
    notes: describeFailures(snapshot()),
  };
}

/** AliExpress prices are in dollars. The margin needs them in the report's currency, so a rate is used here, once. Without one there are no supplier prices. */
async function inCurrencyOf({ currency }: Country, offers: SupplierOffer[]): Promise<SupplierOffer[]> {
  if (currency === "USD" || offers.length === 0) return offers;
  const rates = await getRates();
  return offers.flatMap((offer) => {
    const price = convertAmount(offer.price, "USD", currency, rates);
    return price === null ? [] : [{ ...offer, price }];
  });
}

export function describeFailures(scans: Scan[]): string[] {
  const failed = scans.filter((scan) => scan.status === "failed").map(({ name }) => (name === "Other" ? "other stores" : name));
  return [
    ...scans.filter((scan) => scan.status === "unavailable").map(({ name }) => `${name} data unavailable.`),
    ...(failed.length > 0 ? [`Not included because they didn't respond: ${failed.join(", ")}.`] : []),
  ];
}

/** Finds independent stores on the web, then checks which run on Shopify and sell this. */
async function searchShopifyStores(product: string, link: URL | null, country: Country): Promise<Competitor[]> {
  const pages = await searchWeb({ purpose: "stores", query: `buy ${product} online store`, maxResults: 10, excludeDomains: NOT_STORES });
  const hosts = storeHosts([...(link ? [link.href] : []), ...pages.map((page) => page.url)], country.currency === "USD");
  const results = await Promise.allSettled(hosts.map((host) => searchShopifyStore(host, product, country)));
  return results.flatMap(valueOr);
}

function storeHosts(urls: string[], dollarsOnly: boolean): string[] {
  const isStore = (host: string) =>
    isPublicHost(host) && (!dollarsOnly || DOLLAR_DOMAIN.test(host)) && !NOT_STORES.some((site) => host === site || host.endsWith(`.${site}`));
  const hosts = urls.map((url) => new URL(url).hostname.toLowerCase());
  return [...new Set(hosts)].filter(isStore).slice(0, MAX_STORES);
}
