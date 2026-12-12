import "server-only";
import { z } from "zod";
import { countryCodeSchema, currencyCodeSchema, type CountryCode, type CurrencyCode } from "./countries";
import { competitorSchema, type Competitor } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";

/** A saved rival, with the country and currency of the report it came from, so its price can be shown properly. */
export type SavedCompetitor = { competitor: Competitor; reportId: string | null; country: CountryCode; currency: CurrencyCode };

const competitorsSchema = z.object({ competitors: z.array(competitorSchema) });
const marketRowSchema = z.object({ id: z.string(), country: countryCodeSchema, currency: currencyCodeSchema });

/** Newest first. Throws if they can't be read. */
export async function loadSaved(userId: string): Promise<SavedCompetitor[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("saved_competitors")
    .select("report_id, competitor")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Loading saved competitors failed: ${error.message}`);
  const markets = await loadMarkets(data.flatMap(({ report_id }) => (report_id ? [report_id] : [])));
  return data.flatMap((row) => {
    const competitor = competitorSchema.safeParse(row.competitor);
    if (!competitor.success) return [];
    const { country, currency } = markets.get(row.report_id ?? "") ?? { country: "WW" as const, currency: "USD" as const };
    return [{ competitor: competitor.data, reportId: row.report_id, country, currency }];
  });
}

/** Where each report was researched. Reports from before the country picker, or deleted ones, are worldwide dollars. */
async function loadMarkets(reportIds: string[]): Promise<Map<string, { country: CountryCode; currency: CurrencyCode }>> {
  if (reportIds.length === 0) return new Map();
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("reports").select("id, country:result->country, currency:result->currency").in("id", reportIds);
  const rows = (data ?? []).flatMap((row) => marketRowSchema.safeParse(row).data ?? []);
  return new Map(rows.map(({ id, country, currency }) => [id, { country, currency }]));
}

/** For pages that should still open when saved products can't be read. */
export async function loadSavedSafely(userId: string): Promise<SavedCompetitor[]> {
  try {
    return await loadSaved(userId);
  } catch (error) {
    console.error(error);
    return [];
  }
}

/** Links already saved, to mark them in a report. */
export async function loadSavedLinks(userId: string): Promise<string[]> {
  return (await loadSavedSafely(userId)).map(({ competitor }) => competitor.link);
}

/** A competitor exactly as it appears in one of the user's own reports, or null. */
export async function findCompetitor(userId: string, reportId: string, link: string): Promise<Competitor | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("reports").select("result").eq("id", reportId).eq("user_id", userId).maybeSingle();
  const result = competitorsSchema.safeParse(data?.result);
  return result.data?.competitors.find((competitor) => competitor.link === link) ?? null;
}
