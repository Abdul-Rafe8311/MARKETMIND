import { ask } from "@/lib/ai";
import { relevantAnswerSchema, type CompetitorsOutput, type SearchOutput } from "@/lib/schemas/agents";
import type { Competitor, Market } from "@/lib/schemas/report";

const MAX_CANDIDATES = 60;
const MAX_SHOWN = 10;
const MAX_SHOWN_PER_MARKETPLACE = 4;

/** Keeps the true rivals from every marketplace and measures the market. */
export async function runCompetitors(search: SearchOutput): Promise<CompetitorsOutput> {
  const candidates = dedupe(search.listings).slice(0, MAX_CANDIDATES);
  const [relevant, suppliers] = await Promise.all([
    keepRelevant("rivals", search.product, candidates),
    keepRelevant("suppliers", search.product, search.suppliers),
  ]);
  if (relevant.length === 0) throw new Error(`No competitors found for "${search.product}"`);

  const rivals = byDemand(relevant);
  return {
    market: measureMarket(rivals),
    competitors: pickShown(rivals),
    amazonUrls: rivals.filter((rival) => /amazon\.com/.test(rival.link)).slice(0, 2).map((rival) => rival.link),
    supplierPrices: suppliers.map((offer) => offer.price),
  };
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
export async function keepRelevant<T extends { name: string; price: number }>(
  kind: "rivals" | "suppliers",
  product: string,
  candidates: T[],
): Promise<T[]> {
  if (candidates.length === 0) return [];
  const list = candidates.map((item, index) => `${index}. ${item.name.slice(0, 90)}, $${item.price}`).join("\n");
  try {
    const { relevant } = await ask({
      name: `relevant-${kind}`,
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

/** The most-reviewed rivals, without letting one marketplace crowd out the rest. */
export function pickShown(sorted: Competitor[]): Competitor[] {
  const perMarketplace = new Map<string, number>();
  const isWithinShare = ({ marketplace }: Competitor) => {
    const seen = perMarketplace.get(marketplace) ?? 0;
    perMarketplace.set(marketplace, seen + 1);
    return seen < MAX_SHOWN_PER_MARKETPLACE;
  };
  const varied = sorted.filter(isWithinShare);
  const extras = sorted.filter((rival) => !varied.includes(rival));
  return byDemand([...varied, ...extras].slice(0, MAX_SHOWN));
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
