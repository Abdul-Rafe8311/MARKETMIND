import type { Verdict } from "./supabase/types";

type ExampleCompetitor = { name: string; price: number; rating: number; reviews: number };

const competitors: ExampleCompetitor[] = [
  { name: "Halden Steel 30oz", price: 34.95, rating: 4.6, reviews: 4210 },
  { name: "Kovra Classic", price: 29, rating: 4.4, reviews: 3186 },
  { name: "Everpour Slim", price: 24.5, rating: 4.1, reviews: 2740 },
  { name: "Northmug Trail", price: 39.99, rating: 4.7, reviews: 1925 },
  { name: "Basin & Co", price: 18.99, rating: 3.9, reviews: 1310 },
  { name: "Tidewell Grip", price: 31.5, rating: 4.3, reviews: 904 },
];

/** Made up, to show how MarketMind works. Anything that shows it must call it an example. */
export const EXAMPLE = {
  product: "Insulated tumbler",
  verdict: "GO" satisfies Verdict,
  score: 82,
  reason: "Buyers want it, but they're tired of lids that leak. Fix that and come in under the typical price.",
  listings: 38,
  typicalPrice: 30.25,
  reviews: competitors.reduce((total, { reviews }) => total + reviews, 0),
  suggestedPrice: 27.99,
  margin: { cost: 9.4, profit: 18.59, percent: 66 },
  competitors,
  complaints: [
    { theme: "The lid leaks in a bag", quote: "Soaked my laptop on day two." },
    { theme: "Paint chips within weeks", quote: "Looks ten years old already." },
    { theme: "Too wide for a cup holder", quote: "Great cup. Can't drive with it." },
  ],
} as const;
