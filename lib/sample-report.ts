import type { Competitor, Market } from "./schemas/report";

/** Invented stores and numbers for the landing page, where they are labelled as a sample. */
const SAMPLE_PRICES: [store: string, price: number, reviewCount: number][] = [
  ["Frostwell", 8.99, 5120],
  ["Dewdrop Beauty", 9.5, 1840],
  ["Coolskin", 11.99, 3310],
  ["Morrow Skin", 12.99, 960],
  ["Northbeam", 13.49, 2205],
  ["Pale Moon", 14.99, 410],
  ["Softly", 16.0, 730],
  ["Calm Face Co", 17.5, 295],
  ["Halden", 34.0, 188],
  ["Ritual Stone", 38.0, 94],
];

export const sampleCompetitors: Competitor[] = SAMPLE_PRICES.map(([store, price, reviewCount]) => ({
  name: "Ice roller",
  store,
  price,
  reviewCount,
  rating: null,
  link: "https://example.com",
  marketplace: "Shopify",
  bestSellerRank: null,
}));

export const sampleMarket: Market = {
  competitorCount: 10,
  minPrice: 8.99,
  medianPrice: 14.24,
  maxPrice: 38,
  reviewVolume: 15152,
};

export const sampleVerdict = {
  verdict: "GO",
  score: 74,
  reason: "Plenty of demand, and nobody sells between $18 and $34. Buyers keep complaining that cheap rollers leak.",
} as const;
