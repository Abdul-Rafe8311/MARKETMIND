import { z } from "zod";
import { countryCodeSchema, currencyCodeSchema } from "../countries";

const httpUrl = z.url({ protocol: /^https?$/ });

export const MARKETPLACES = ["Amazon", "Walmart", "eBay", "Target", "Etsy", "Shopify", "Other"] as const;
export type Marketplace = (typeof MARKETPLACES)[number];

export const SCANNED = [...MARKETPLACES, "AliExpress", "TikTok"] as const;
export type ScanName = (typeof SCANNED)[number];

/** One line of the "Marketplaces scanned" checklist. */
export const scanSchema = z.object({
  name: z.enum(SCANNED),
  status: z.enum(["scanning", "found", "empty", "failed", "unavailable"]),
  count: z.number().int(),
});
export type Scan = z.infer<typeof scanSchema>;

export const trendSchema = z.object({
  videoCount: z.number().int(),
  recentCount: z.number().int(),
  views: z.number().int(),
});
export type Trend = z.infer<typeof trendSchema>;

export const competitorSchema = z.object({
  name: z.string(),
  store: z.string(),
  price: z.number().positive(),
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().nonnegative().nullable(),
  link: httpUrl,
  marketplace: z.enum(MARKETPLACES),
  bestSellerRank: z.object({ rank: z.number(), category: z.string() }).nullable(),
  /** Missing from reports made before pictures were kept. A bad one is dropped, not the listing. */
  image: httpUrl.nullish().catch(null),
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
  /** The currency of every price in this report, as found. Display conversion never changes it. Older reports are in dollars. */
  currency: currencyCodeSchema,
});
export type MarketFindings = z.infer<typeof marketFindingsSchema>;

/** The free part of a report. Nothing locked may be added here. */
export const reportResultSchema = marketFindingsSchema.extend({
  reason: z.string(),
  complaintCount: z.number().int(),
  praiseCount: z.number().int(),
  scans: z.array(scanSchema),
  trend: trendSchema.nullable(),
  notes: z.array(z.string()),
  /** The country the seller chose. Reports made before the picker have none, which means worldwide. */
  country: countryCodeSchema,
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

/** Max only, and stored apart from the other insights for that reason. */
export const marginSchema = z.object({
  supplierCost: z.number().positive(),
  profit: z.number(),
  percent: z.number(),
});
export type Margin = z.infer<typeof marginSchema>;

/** The paid part of a report, stored where free users cannot read it. */
export const insightsSchema = z.object({
  complaints: z.array(themeSchema),
  praises: z.array(themeSchema),
  strategy: strategySchema,
});
export type Insights = z.infer<typeof insightsSchema>;

export const VERDICTS = ["GO", "RISKY", "NO-GO"] as const;

/** A finished report with nothing held back, for samples and PDFs. */
export const fullReportSchema = z.object({
  verdict: z.enum(VERDICTS),
  score: z.number().int(),
  result: reportResultSchema,
  insights: insightsSchema,
  margin: marginSchema.nullable(),
});
export type FullReport = z.infer<typeof fullReportSchema>;
