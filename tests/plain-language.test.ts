import { describe, expect, it } from "vitest";
import { describeBuzz, describeCompetition, describeDemand } from "@/lib/plain-language";
import type { Market } from "@/lib/schemas/report";

const market = (changes: Partial<Market>): Market => ({
  competitorCount: 20,
  minPrice: 5,
  medianPrice: 10,
  maxPrice: 20,
  reviewVolume: 5000,
  ...changes,
});

describe("plain-language findings", () => {
  it.each([
    [5, 0, "have passed"],
    [5, 1, "Only 1 of the 5 top videos is"],
    [5, 2, "Only 2 of the 5 top videos are"],
    [5, 3, "talking about it now"],
    [5, 5, "All 5 top videos are from"],
    [1, 1, "The top video is from"],
    [1, 0, "have passed"],
  ])("%i TikTok videos, %i recent", (videoCount, recentCount, words) =>
    expect(describeBuzz({ videoCount, recentCount, views: 1 })).toContain(words),
  );

  it.each([
    [10, "room for you"],
    [30, "Plenty"],
    [31, "Crowded"],
  ])("%i competitors", (competitorCount, words) =>
    expect(describeCompetition(market({ competitorCount }))).toContain(words),
  );

  it.each([
    [999, "Few people"],
    [1000, "do buy"],
    [10_000, "Lots of people"],
  ])("%i reviews", (reviewVolume, words) => expect(describeDemand(market({ reviewVolume }))).toContain(words));
});
