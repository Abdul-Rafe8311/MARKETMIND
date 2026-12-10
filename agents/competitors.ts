import { searchAmazon } from "@/lib/apify";
import { ask } from "@/lib/ai";
import { relevantAnswerSchema, type CompetitorsOutput, type SearchOutput } from "@/lib/schemas/agents";
import type { Competitor, Market } from "@/lib/schemas/report";
import { searchShopifyStore } from "@/lib/shopify";

const MAX_CANDIDATES = 50;
const MAX_SHOWN = 10;

/** Combines every source into one list of true rivals with price statistics. */
export async function runCompetitors(search: SearchOutput): Promise<CompetitorsOutput> {
  const [amazon, stores] = await Promise.all([
    searchAmazon(search.product).catch(logAndReturnNull),
    Promise.allSettled(search.storeHosts.map((host) => searchShopifyStore(host, search.product))),
  ]);
  const shopify = stores.flatMap((store) => (store.status === "fulfilled" ? store.value : []));

  const candidates = dedupe([...search.listings, ...shopify, ...(amazon ?? [])]).slice(0, MAX_CANDIDATES);
  const rivals = byDemand(await keepRelevant(search.product, candidates));
  if (rivals.length === 0) throw new Error(`No competitors found for "${search.product}"`);

  return {
    market: measureMarket(rivals),
    competitors: rivals.slice(0, MAX_SHOWN),
    amazonUrls: rivals.filter((rival) => rival.source === "Amazon").slice(0, 3).map((rival) => rival.link),
    notes: amazon ? [] : ["Amazon didn't respond, so its sellers are missing."],
  };
}

function logAndReturnNull(error: unknown): null {
  console.error("Amazon search failed:", error);
  return null;
}

export function dedupe(competitors: Competitor[]): Competitor[] {
  const unique = new Map<string, Competitor>();
  for (const competitor of competitors) {
    const key = `${competitor.store}|${competitor.name}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
    if (!unique.has(key)) unique.set(key, competitor);
  }
  return [...unique.values()];
}

/** Drops accessories and look-alikes. If the model is unavailable, keeps everything. */
async function keepRelevant(product: string, candidates: Competitor[]): Promise<Competitor[]> {
  if (candidates.length === 0) return [];
  const list = candidates.map((item, index) => `${index}. ${item.name.slice(0, 90)}, $${item.price}, ${item.store}`).join("\n");
  try {
    const { relevant } = await ask({
      model: "fast",
      schema: relevantAnswerSchema,
      task: `List the index numbers of listings a shopper would treat as the same kind of product as "${product}". Leave out accessories, spare parts, bulk lots and unrelated items.`,
      data: list,
    });
    const kept = new Set(relevant);
    return candidates.filter((_, index) => kept.has(index));
  } catch {
    return candidates;
  }
}

function byDemand(competitors: Competitor[]): Competitor[] {
  return competitors.toSorted((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
}

export function measureMarket(competitors: Competitor[]): Market {
  const prices = competitors.map((item) => item.price).sort((a, b) => a - b);
  return {
    competitorCount: competitors.length,
    minPrice: prices[0],
    medianPrice: median(prices),
    maxPrice: prices[prices.length - 1],
    reviewVolume: competitors.reduce((total, item) => total + (item.reviewCount ?? 0), 0),
  };
}

function median(sorted: number[]): number {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
