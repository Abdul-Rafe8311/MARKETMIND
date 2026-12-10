import { ask } from "@/lib/gemini";
import {
  strategyAnswerSchema,
  type CompetitorsOutput,
  type ReviewsOutput,
  type StrategistOutput,
} from "@/lib/schemas/agents";
import type { Theme } from "@/lib/schemas/report";

const GO_SCORE = 70;
const RISKY_SCORE = 40;

type StrategistInput = { product: string; rivals: CompetitorsOutput; voice: ReviewsOutput };

/** Weighs the evidence into a verdict and a plan to beat the competition. */
export async function runStrategist({ product, rivals, voice }: StrategistInput): Promise<StrategistOutput> {
  const answer = await ask({
    model: "smart",
    schema: strategyAnswerSchema,
    task: `You advise small Shopify sellers. Decide whether a new seller should sell "${product}".

Score it from 0 to 100:
- 70 and above: clear demand, plus a gap a newcomer can use (a complaint nobody fixes, or a price gap).
- 40 to 69: demand exists, but competition or margins make it uncertain.
- Below 40: crowded with no gap, too little demand, or no room for profit.

Review counts show demand. They are not sales: never state or estimate how many units anyone sells.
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
      missingData: [...rivals.notes, ...voice.notes],
    }),
  });

  const score = Math.round(Math.min(100, Math.max(0, answer.score)));
  return {
    verdict: verdictFor(score),
    score,
    reason: answer.reason,
    strategy: {
      suggestedPrice: answer.suggestedPrice > 0 ? answer.suggestedPrice : rivals.market.medianPrice,
      priceRationale: answer.priceRationale,
      angle: answer.angle,
      hooks: answer.hooks.slice(0, 3),
    },
  };
}

export function verdictFor(score: number): StrategistOutput["verdict"] {
  if (score >= GO_SCORE) return "GO";
  return score >= RISKY_SCORE ? "RISKY" : "NO-GO";
}

function summariseTheme({ theme, detail }: Theme): string {
  return `${theme}: ${detail}`;
}
