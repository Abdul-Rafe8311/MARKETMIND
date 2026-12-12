/** The different ways of asking, so each extra search or query brings back something new. */
const STORES = ["buy %p online store", "%p shop official store", "%p best price online shop", "%p brand website order"];
const REDDIT = ["%p worth it problems", "%p regret disappointed", "%p recommendations"];
const REVIEWS = ["%p customer reviews complaints", "%p review pros and cons", "%p honest review long term"];
const SHOPPING = ["%p", "%p buy online", "best %p", "%p price"];

const fill = (templates: string[], product: string, count: number): string[] =>
  templates.slice(0, count).map((template) => template.replace("%p", product));

/** Google Shopping queries: the product itself first, so the cheap first check is the one that's reused. */
export const shoppingQueries = (product: string, count: number): string[] => fill(SHOPPING, product, count);

/**
 * Splits a plan's Tavily searches between stores, Reddit and review sites, one each in turn:
 * 3 is one of each, 7 is 3 store, 2 Reddit and 2 review searches.
 */
export function webQueries(product: string, searches: number): { stores: string[]; reddit: string[]; reviews: string[] } {
  const share = (offset: number) => Math.floor((searches - offset + 2) / 3);
  return {
    stores: fill(STORES, product, share(0)),
    reddit: fill(REDDIT, product, share(1)),
    reviews: fill(REVIEWS, product, share(2)),
  };
}
