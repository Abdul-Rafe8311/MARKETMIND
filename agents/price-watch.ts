import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { searchGoogleShoppingNow } from "@/lib/serper";
import { dedupe, keepRelevant, measureMarket } from "./competitors";

// Keeps one daily run inside the route's time limit. Anything left goes first tomorrow.
const MAX_CHECKS_PER_RUN = 40;

/** Records what competitors charge for a product today. */
export async function recordPrices(reportId: string, product: string): Promise<void> {
  const listings = await keepRelevant("rivals", product, dedupe(await searchGoogleShoppingNow(product)));
  if (listings.length === 0) throw new Error(`No prices found for "${product}"`);

  const market = measureMarket(listings);
  const { error } = await createAdminSupabase().from("price_snapshots").insert({
    report_id: reportId,
    min_price: market.minPrice,
    median_price: market.medianPrice,
    max_price: market.maxPrice,
    listing_count: market.competitorCount,
  });
  if (error) throw new Error(error.message);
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
      await recordPrices(report_id, product);
    } catch (cause) {
      failed += 1;
      console.error(`Price check for ${report_id} failed:`, cause);
    }
    await supabase.from("price_watches").update({ last_checked_at: new Date().toISOString() }).eq("report_id", report_id);
  }
  return { checked: watches.length - failed, failed };
}
