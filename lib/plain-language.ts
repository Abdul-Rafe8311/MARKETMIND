import type { Market, Trend } from "./schemas/report";
import { formatPrice } from "./utils";

/** What the number of competing listings means for a new seller. */
export function describeCompetition({ competitorCount }: Market): string {
  if (competitorCount <= 10) return "Not many sellers, so there's room for you.";
  if (competitorCount <= 30) return "Plenty of sellers. You'll need a reason to be picked.";
  return "Crowded. You'll need to be clearly different.";
}

export function describePrices({ medianPrice }: Market): string {
  return `Half of them charge under ${formatPrice(medianPrice)}.`;
}

/** Reviews are the only public clue to demand: stores don't publish sales. */
export function describeDemand({ reviewVolume }: Market): string {
  if (reviewVolume >= 10_000) return "Lots of people buy this. Stores don't publish sales, so reviews are the best clue.";
  if (reviewVolume >= 1_000) return "People do buy this. Stores don't publish sales, so reviews are the best clue.";
  return "Few people review this, so demand may be small.";
}

/** Whether TikTok's interest is current or has passed. */
export function describeBuzz({ videoCount, recentCount }: Trend): string {
  if (videoCount === 1) {
    return recentCount === 1
      ? "The top video is from the last 3 months, so people may be talking about it now."
      : "The top video is over 3 months old, so the buzz may have passed.";
  }
  if (recentCount === 0) return `All ${videoCount} top videos are over 3 months old, so the buzz may have passed.`;
  if (recentCount === videoCount) {
    return `All ${videoCount} top videos are from the last 3 months, so people are talking about it now.`;
  }
  return recentCount * 2 >= videoCount
    ? `${recentCount} of the ${videoCount} top videos are from the last 3 months, so people are talking about it now.`
    : `Only ${recentCount} of the ${videoCount} top videos ${recentCount === 1 ? "is" : "are"} from the last 3 months, so interest may be fading.`;
}
