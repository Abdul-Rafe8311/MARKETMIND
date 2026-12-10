import { z } from "zod";
import {
  competitorSchema,
  marginSchema,
  marketSchema,
  scanSchema,
  strategySchema,
  themeSchema,
  trendSchema,
} from "./report";

// Agent inputs and outputs --------------------------------------------------

export const supplierOfferSchema = z.object({ name: z.string(), price: z.number().positive() });
export type SupplierOffer = z.infer<typeof supplierOfferSchema>;

export const searchOutputSchema = z.object({
  product: z.string(),
  listings: z.array(competitorSchema),
  suppliers: z.array(supplierOfferSchema),
  trend: trendSchema.nullable(),
  scans: z.array(scanSchema),
  notes: z.array(z.string()),
});
export type SearchOutput = z.infer<typeof searchOutputSchema>;

export const competitorsOutputSchema = z.object({
  market: marketSchema,
  competitors: z.array(competitorSchema),
  amazonUrls: z.array(z.string()),
  supplierPrices: z.array(z.number().positive()),
});
export type CompetitorsOutput = z.infer<typeof competitorsOutputSchema>;

export const reviewsOutputSchema = z.object({
  complaints: z.array(themeSchema),
  praises: z.array(themeSchema),
  notes: z.array(z.string()),
});
export type ReviewsOutput = z.infer<typeof reviewsOutputSchema>;

export const strategistOutputSchema = z.object({
  verdict: z.enum(["GO", "RISKY", "NO-GO"]),
  score: z.number().int().min(0).max(100),
  reason: z.string(),
  strategy: strategySchema,
  margin: marginSchema.nullable(),
});
export type StrategistOutput = z.infer<typeof strategistOutputSchema>;

// What the model is asked to return -----------------------------------------
// Strict structured output needs every field required. Plain numbers only:
// .int() adds limits that strict mode may reject.

export const productAnswerSchema = z.object({
  product: z.string().describe("Short generic product name a shopper would search for, 2 to 6 words"),
});

export const relevantAnswerSchema = z.object({
  relevant: z.array(z.number()).describe("Index numbers of listings that are the same kind of product"),
});

const themeAnswerSchema = z.object({
  theme: z.string().describe("3 to 6 plain words"),
  detail: z.string().describe("One sentence on what customers say"),
  quote: z.string().describe("Short quote copied exactly from a source, or an empty string"),
  sourceId: z.number().describe("Number of the source the quote came from"),
});

export const voiceAnswerSchema = z.object({
  complaints: z.array(themeAnswerSchema).describe("Up to 5, most common first"),
  praises: z.array(themeAnswerSchema).describe("Up to 5, most common first"),
});
export type ThemeAnswer = z.infer<typeof themeAnswerSchema>;

export const strategyAnswerSchema = z.object({
  score: z.number().describe("0 to 100: how promising this is for a new small seller"),
  reason: z.string().describe("One plain sentence, under 30 words, about demand, competition and market prices only. Do not mention complaints, reviews' content, a suggested price, supplier cost or profit"),
  suggestedPrice: z.number().describe("Launch price in US dollars"),
  priceRationale: z.string().describe("One sentence"),
  angle: z.string().describe("Two or three sentences on how to beat these competitors"),
  hooks: z.array(z.string()).describe("Exactly 3 marketing hooks, each under 15 words"),
});
