import { z } from "zod";

const httpUrl = z.url({ protocol: /^https?$/ });

export const competitorSchema = z.object({
  name: z.string(),
  store: z.string(),
  price: z.number().positive(),
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().nonnegative().nullable(),
  link: httpUrl,
  source: z.enum(["Google Shopping", "Amazon", "Shopify"]),
});
export type Competitor = z.infer<typeof competitorSchema>;

export const marketSchema = z.object({
  competitorCount: z.number().int(),
  minPrice: z.number(),
  medianPrice: z.number(),
  maxPrice: z.number(),
  reviewVolume: z.number().int(),
});
export type Market = z.infer<typeof marketSchema>;

/** Shown while the report is still running. */
export const marketFindingsSchema = z.object({
  product: z.string(),
  market: marketSchema,
  competitors: z.array(competitorSchema),
});
export type MarketFindings = z.infer<typeof marketFindingsSchema>;

/** The free part of a report. Nothing locked may be added here. */
export const reportResultSchema = marketFindingsSchema.extend({
  reason: z.string(),
  complaintCount: z.number().int(),
  praiseCount: z.number().int(),
  notes: z.array(z.string()),
});
export type ReportResult = z.infer<typeof reportResultSchema>;

export const themeSchema = z.object({
  theme: z.string(),
  detail: z.string(),
  quote: z.string().nullable(),
  sourceUrl: httpUrl.nullable(),
});
export type Theme = z.infer<typeof themeSchema>;

export const strategySchema = z.object({
  suggestedPrice: z.number().positive(),
  priceRationale: z.string(),
  angle: z.string(),
  hooks: z.array(z.string()),
});
export type Strategy = z.infer<typeof strategySchema>;

/** The Pro part of a report, stored where free users cannot read it. */
export const insightsSchema = z.object({
  complaints: z.array(themeSchema),
  praises: z.array(themeSchema),
  strategy: strategySchema,
});
export type Insights = z.infer<typeof insightsSchema>;
