import { z } from "zod";
import { currencyCodeSchema } from "../countries";
import { competitorSchema, marketSchema, scanSchema } from "./report";

// What each agent saves while it works. Free users can read all of it, so nothing locked may be added here.

export const searchProgressSchema = z.object({
  product: z.string().optional(),
  image: z.string().nullish(),
  scans: z.array(scanSchema).default([]),
});
export type SearchProgress = z.infer<typeof searchProgressSchema>;

export const competitorsProgressSchema = z.object({
  candidates: z.number().optional(),
  market: marketSchema.optional(),
  competitors: z.array(competitorSchema).default([]),
  currency: currencyCodeSchema,
});
export type CompetitorsProgress = z.infer<typeof competitorsProgressSchema>;

/** Counts only: the complaints themselves are part of Pro. */
export const reviewsProgressSchema = z.object({
  pages: z.number().optional(),
  complaints: z.number().optional(),
  praises: z.number().optional(),
});
export type ReviewsProgress = z.infer<typeof reviewsProgressSchema>;
