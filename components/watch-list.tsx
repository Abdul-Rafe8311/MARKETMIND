import Link from "next/link";
import { Button } from "@/components/ui/button";
import { describePriceChange } from "@/lib/price-change";
import { createServerSupabase } from "@/lib/supabase/server";

/** Every watched product and how its price has moved. Row-level security limits it to Max users. */
export async function WatchList() {
  const supabase = await createServerSupabase();
  const { data: watches } = await supabase.from("price_watches").select("report_id, product").order("created_at");
  if (!watches?.length) {
    return (
      <div className="max-w-xl rounded-xl border border-edge bg-card p-6">
        <p className="mb-5">You&apos;re not watching anything yet. Open a report and start a price watch at the bottom.</p>
        <Button asChild>
          <Link href="/reports">Open research history</Link>
        </Button>
      </div>
    );
  }

  const ids = watches.map((watch) => watch.report_id);
  const { data: snapshots } = await supabase
    .from("price_snapshots")
    .select("report_id, median_price")
    .in("report_id", ids)
    .order("checked_at");

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {watches.map(({ report_id, product }) => (
        <li key={report_id}>
          <Link
            href={`/report/${report_id}#price-watch`}
            className="block h-full rounded-xl border border-edge bg-card p-5 transition duration-200 hover:-translate-y-1 hover:border-ticket"
          >
            <span className="block text-lg font-bold first-letter:uppercase">{product}</span>
            <span className="mt-1 block text-muted">
              {describePriceChange((snapshots ?? []).filter((check) => check.report_id === report_id))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
