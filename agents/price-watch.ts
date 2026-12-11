import "server-only";
import { sendReportEmail } from "@/lib/email/report-email";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatPrice } from "@/lib/utils";
import { searchGoogleShoppingNow } from "@/lib/serper";
import { dedupe, keepRelevant, measureMarket } from "./competitors";

// Keeps one daily run inside the route's time limit. Anything left goes first tomorrow.
const MAX_CHECKS_PER_RUN = 40;

/** How far the median price must move between checks for the owner to be emailed. */
export const ALERT_CHANGE = 0.05;

/** The sentence a price alert opens with, or null when the move is too small to matter. */
export function describeAlert(previous: number | null, current: number): string | null {
  if (previous === null || previous <= 0 || Math.abs(current - previous) / previous < ALERT_CHANGE) return null;
  return `The typical price went ${current > previous ? "up" : "down"} from ${formatPrice(previous)} to ${formatPrice(current)}.`;
}

/** Records what competitors charge for a product today, and returns the sentence for an alert if the price moved enough. */
export async function recordPrices(reportId: string, product: string): Promise<string | null> {
  const listings = await keepRelevant("rivals", product, dedupe(await searchGoogleShoppingNow(product)));
  if (listings.length === 0) throw new Error(`No prices found for "${product}"`);

  const market = measureMarket(listings);
  const { data: last } = await createAdminSupabase()
    .from("price_snapshots")
    .select("median_price")
    .eq("report_id", reportId)
    .order("checked_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await createAdminSupabase().from("price_snapshots").insert({
    report_id: reportId,
    min_price: market.minPrice,
    median_price: market.medianPrice,
    max_price: market.maxPrice,
    listing_count: market.competitorCount,
  });
  if (error) throw new Error(error.message);
  return describeAlert(last?.median_price ?? null, market.medianPrice);
}

/** Emails the report's owner about a price move. A failure is logged and never stops the checks. */
async function sendAlert(reportId: string, alert: string): Promise<void> {
  const { data } = await createAdminSupabase().from("reports").select("user_id").eq("id", reportId).maybeSingle();
  if (data) await sendReportEmail({ userId: data.user_id, reportId, type: "price_alert", alert });
}

/** The daily job. One product that can't be checked never stops the rest. */
export async function checkDueWatches(): Promise<{ checked: number; failed: number }> {
  const supabase = createAdminSupabase();
  const { data: watches, error } = await supabase.rpc("due_price_watches", { p_limit: MAX_CHECKS_PER_RUN });
  if (error) throw new Error(error.message);

  let failed = 0;
  // One at a time, to stay under Groq's per-minute limit.
  for (const { report_id, product } of watches) {
    try {
      const alert = await recordPrices(report_id, product);
      if (alert) await sendAlert(report_id, alert);
    } catch (cause) {
      failed += 1;
      console.error(`Price check for ${report_id} failed:`, cause);
    }
    await supabase.from("price_watches").update({ last_checked_at: new Date().toISOString() }).eq("report_id", report_id);
  }
  return { checked: watches.length - failed, failed };
}
