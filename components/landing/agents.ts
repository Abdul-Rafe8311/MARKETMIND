export type CardId = "google" | "amazon" | "tiktok" | "reviews";

/** The four agents, in the order the landing page tells the story. */
export const AGENT_NAMES: Record<CardId, string> = {
  google: "Google Shopping",
  amazon: "Amazon",
  tiktok: "TikTok",
  reviews: "Review Intelligence",
};

export const AGENT_IDS: CardId[] = ["google", "amazon", "tiktok", "reviews"];
