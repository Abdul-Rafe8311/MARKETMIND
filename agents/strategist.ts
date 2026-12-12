import { ask } from "@/lib/ai";
import type { CurrencyCode } from "@/lib/countries";
import { strategyAnswerSchema, type CompetitorsOutput, type ReviewsOutput, type SearchOutput, type StrategistOutput } from "@/lib/schemas/agents";
import type { Margin, Theme } from "@/lib/schemas/report";
import { GO_SCORE, RISKY_SCORE } from "@/lib/verdict";

type StrategistInput = { search: SearchOutput; rivals: CompetitorsOutput; voice: ReviewsOutput; currency: CurrencyCode };

/** Weighs the evidence into a verdict and a plan to beat the competition. */
export async function runStrategist({ search, rivals, voice, currency }: StrategistInput): Promise<StrategistOutput> {
  const answer = await ask({
    name: "strategy",
    model: "smart",
    schema: strategyAnswerSchema,
    task: `You advise small Shopify sellers. Decide whether a new seller should sell "${search.product}".

Score it from 0 to 100:
- 70 and above: clear demand, plus a gap a newcomer can use (a complaint nobody fixes, or a price gap).
- 40 to 69: demand exists, but competition or margins make it uncertain.
- Below 40: crowded with no gap, too little demand, or no room for profit.

Review counts show demand. They are not sales: never state or estimate how many units anyone sells.
Use only figures that appear in the data. Never make up a number.
Every price in the data, and the price you suggest, is in ${currency}.
Never mention supplier cost, profit or margin in your answer: those are shown separately.
The reason is read by people who haven't paid. Argue for your score using only demand, the number of competitors and market prices. Never name or hint at a specific complaint, gap or improvement there.
Write plainly, for someone with no jargon. Be direct when the answer is no.`,
    data: JSON.stringify({
      market: rivals.market,
      competitors: rivals.competitors.map(({ name, store, price, rating, reviewCount }) => ({
        name,
        store,
        price,
        rating,
        reviewCount,
      })),
      complaints: voice.complaints.map(summariseTheme),
      praises: voice.praises.map(summariseTheme),
      supplierCostBeforeShipping: supplierCost(rivals.supplierPrices),
      tiktok: search.trend,
      missingData: [...search.notes, ...voice.notes],
    }),
  });

  const suggestedPrice = answer.suggestedPrice > 0 ? answer.suggestedPrice : rivals.market.medianPrice;
  const score = Math.round(Math.min(100, Math.max(0, answer.score)));
  return {
    verdict: verdictFor(score),
    score,
    reason: answer.reason,
    strategy: {
      suggestedPrice,
      priceRationale: answer.priceRationale,
      angle: answer.angle,
      hooks: answer.hooks.slice(0, 3),
    },
    margin: estimateMargin(suggestedPrice, rivals.supplierPrices),
  };
}

/**
 * A cautious cost: three quarters of suppliers charge this or less. AliExpress
 * fills its results with first-order teaser prices, which drag down the middle.
 */
function supplierCost(prices: number[]): number | null {
  if (prices.length === 0) return null;
  return prices.toSorted((a, b) => a - b)[Math.ceil(prices.length * 0.75) - 1];
}

/** Profit per sale, before shipping, ads and fees. */
export function estimateMargin(suggestedPrice: number, supplierPrices: number[]): Margin | null {
  const cost = supplierCost(supplierPrices);
  if (cost === null) return null;
  const profit = suggestedPrice - cost;
  return { supplierCost: cost, profit, percent: Math.round((profit / suggestedPrice) * 100) };
}

export function verdictFor(score: number): StrategistOutput["verdict"] {
  if (score >= GO_SCORE) return "GO";
  return score >= RISKY_SCORE ? "RISKY" : "NO-GO";
}

function summariseTheme({ theme, detail }: Theme): string {
  return `${theme}: ${detail}`;
}
