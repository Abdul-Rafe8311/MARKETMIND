import "server-only";
import { z } from "zod";
import { runActor, type OnCost } from "./apify";
import { cachedList, normaliseQuery } from "./cache";
import type { Trend } from "./schemas/report";

const MAX_VIDEOS = 5;
const RECENT_MS = 90 * 24 * 60 * 60 * 1000;

const itemSchema = z.object({ playCount: z.number(), createTimeISO: z.string() });

const videoSchema = z.object({ views: z.number(), postedAt: z.string() });
export type TikTokVideo = z.infer<typeof videoSchema>;

/** TikTok's top videos for a product. */
export function searchTikTok(query: string, onCost: OnCost): Promise<TikTokVideo[]> {
  return cachedList({
    source: "tiktok",
    input: { query: normaliseQuery(query) },
    schema: videoSchema,
    fetcher: async () => {
      const items = await runActor({
        actor: "clockworks~tiktok-scraper",
        input: { searchQueries: [query], searchSection: "/video", resultsPerPage: MAX_VIDEOS },
        itemSchema,
        seconds: 35,
        memoryMb: 2048,
        maxCostUsd: 0.5,
        onCost,
      });
      return items.map((item) => ({ views: item.playCount, postedAt: item.createTimeISO }));
    },
  });
}

export function measureTrend(videos: TikTokVideo[], now = Date.now()): Trend | null {
  if (videos.length === 0) return null;
  return {
    videoCount: videos.length,
    recentCount: videos.filter((video) => now - Date.parse(video.postedAt) < RECENT_MS).length,
    views: videos.reduce((total, video) => total + video.views, 0),
  };
}
