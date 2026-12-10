import Link from "next/link";
import { describePriceChange } from "@/lib/price-change";
import { createServerSupabase } from "@/lib/supabase/server";

/** Every watched product and how its price has moved. Row-level security limits it to Max users. */
export async function WatchList() {
  const supabase = await createServerSupabase();
  const { data: watches } = await supabase.from("price_watches").select("report_id, product").order("created_at");
  if (!watches?.length) return null;

  const ids = watches.map((watch) => watch.report_id);
  const { data: snapshots } = await supabase
    .from("price_snapshots")
    .select("report_id, median_price")
    .in("report_id", ids)
    .order("checked_at");

  return (
    <section className="mb-10">
      <h2 className="label-type text-3xl">Prices you&apos;re watching</h2>
      <ul className="mt-3 divide-y divide-line">
        {watches.map(({ report_id, product }) => (
          <li key={report_id}>
            <Link href={`/report/${report_id}`} className="block py-4 hover:bg-shelf">
              <span className="block font-semibold first-letter:uppercase">{product}</span>
              <span className="text-sm text-muted">
                {describePriceChange((snapshots ?? []).filter((check) => check.report_id === report_id))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
