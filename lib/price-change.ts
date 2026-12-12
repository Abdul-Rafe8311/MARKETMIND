import type { PriceSnapshotRow } from "./supabase/types";

/** How the median price has moved, in words. Expects the oldest check first. */
export function describePriceChange(snapshots: Pick<PriceSnapshotRow, "median_price">[], formatPrice: (price: number) => string): string {
  const first = snapshots.at(0);
  const latest = snapshots.at(-1);
  if (!first || !latest) return "First check coming up";
  const now = `Median ${formatPrice(latest.median_price)}`;
  if (snapshots.length === 1) return now;

  const change = latest.median_price - first.median_price;
  if (Math.abs(change) < 0.01) return `${now}, no change`;
  return `${now}, ${change > 0 ? "up" : "down"} ${formatPrice(Math.abs(change))} since you started`;
}
