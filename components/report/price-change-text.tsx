"use client";

import { describePriceChange } from "@/lib/price-change";
import type { PriceSnapshotRow } from "@/lib/supabase/types";
import { useCurrency } from "./currency-context";

/** How the median price has moved, in the currency the page is showing. */
export function PriceChangeText({ snapshots }: { snapshots: Pick<PriceSnapshotRow, "median_price">[] }) {
  return <>{describePriceChange(snapshots, useCurrency().money.format)}</>;
}
