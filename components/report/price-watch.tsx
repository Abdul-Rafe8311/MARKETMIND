import { Card } from "@/components/ui/card";
import { Section, SectionHeader } from "@/components/ui/section";
import { createServerSupabase } from "@/lib/supabase/server";
import { PriceChangeText } from "./price-change-text";
import { PriceHistory } from "./price-history";
import { WatchButton } from "./watch-button";

/** Max only: follows what competitors charge, day by day. */
export async function PriceWatch({ reportId }: { reportId: string }) {
  const supabase = await createServerSupabase();
  const [watch, history] = await Promise.all([
    supabase.from("price_watches").select("report_id").eq("report_id", reportId).maybeSingle(),
    supabase.from("price_snapshots").select("*").eq("report_id", reportId).order("checked_at").limit(365),
  ]);
  const watching = watch.data !== null;
  const snapshots = history.data ?? [];

  return (
    <Section id="price-watch" tone="blush">
      <SectionHeader title="Price watch" intro="We check what competitors charge every day, so you know when the market moves." />
      <Card>
      {(watching || snapshots.length > 0) && <p className="mb-4 text-lg font-semibold">
          <PriceChangeText snapshots={snapshots} />
        </p>}
      {snapshots.length > 1 && (
        <PriceHistory
          points={snapshots.map((check) => ({ day: formatDay(check.checked_at), median: check.median_price }))}
        />
      )}
      <div className="mt-4 first:mt-0">
        <WatchButton key={String(watching)} reportId={reportId} watching={watching} />
      </div>
      </Card>
    </Section>
  );
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
