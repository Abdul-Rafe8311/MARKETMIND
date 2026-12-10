import "server-only";
import { z } from "zod";
import { competitorSchema, type Competitor } from "./schemas/report";
import { createServerSupabase } from "./supabase/server";

export type SavedCompetitor = { competitor: Competitor; reportId: string | null };

const competitorsSchema = z.object({ competitors: z.array(competitorSchema) });

/** Newest first. Throws if they can't be read. */
export async function loadSaved(userId: string): Promise<SavedCompetitor[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("saved_competitors")
    .select("report_id, competitor")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Loading saved competitors failed: ${error.message}`);
  return data.flatMap((row) => {
    const competitor = competitorSchema.safeParse(row.competitor);
    return competitor.success ? [{ competitor: competitor.data, reportId: row.report_id }] : [];
  });
}

/** Links already saved, to mark them in a report. A report still opens if this can't be read. */
export async function loadSavedLinks(userId: string): Promise<string[]> {
  try {
    return (await loadSaved(userId)).map(({ competitor }) => competitor.link);
  } catch (error) {
    console.error(error);
    return [];
  }
}

/** A competitor exactly as it appears in one of the user's own reports, or null. */
export async function findCompetitor(userId: string, reportId: string, link: string): Promise<Competitor | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("reports").select("result").eq("id", reportId).eq("user_id", userId).maybeSingle();
  const result = competitorsSchema.safeParse(data?.result);
  return result.data?.competitors.find((competitor) => competitor.link === link) ?? null;
}
