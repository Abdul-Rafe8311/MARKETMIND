import { ask } from "@/lib/ai";
import { NoCompetitorsError } from "./errors";
import { relevantAnswerSchema, type CompetitorsOutput, type SearchOutput } from "@/lib/schemas/agents";
import type { Competitor, Market } from "@/lib/schemas/report";

const MAX_CANDIDATES = 60;
const MAX_SHOWN = 10;
// Below this, two products could have the same count by chance.
const MIN_SHARED_REVIEWS = 500;
const MAX_SHOWN_PER_MARKETPLACE = 4;

/** Keeps the true rivals from the listings and measures the market. */
export async function runCompetitors(search: SearchOutput, onCandidates: (count: number) => void = () => {}): Promise<CompetitorsOutput> {
  const candidates = dedupe(search.listings).slice(0, MAX_CANDIDATES);
  onCandidates(candidates.length);
  const [relevant, suppliers] = await Promise.all([
    keepRelevant("rivals", search.product, candidates),
    keepRelevant("suppliers", search.product, search.suppliers),
  ]);
  if (relevant.length === 0) throw new NoCompetitorsError(`No competitors found for "${search.product}"`);

  const rivals = byDemand(relevant);
  return {
    market: measureMarket(rivals),
    competitors: pickShown(rivals),
    supplierPrices: suppliers.map((offer) => offer.price),
  };
}

/** Keeps the first of each product, so its reviews and price count once. */
export function dedupe(competitors: Competitor[]): Competitor[] {
  const seen = new Set<string>();
  return competitors.filter((competitor) => {
    const keys = identityKeys(competitor);
    const isNew = !keys.some((key) => seen.has(key));
    for (const key of keys) seen.add(key);
    return isNew;
  });
}

/** Colours of one product are listed apart but share their reviews, so a large matching count gives them away. */
function identityKeys({ store, name, rating, reviewCount }: Competitor): string[] {
  const byName = `${store}|${name}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
  if (reviewCount === null || reviewCount < MIN_SHARED_REVIEWS) return [byName];
  return [byName, `${store}|${rating}|${reviewCount}`.toLowerCase()];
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
