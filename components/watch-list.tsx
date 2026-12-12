import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CARD_LINK } from "@/components/ui/card";
import { describePriceChange } from "@/lib/price-change";
import { countryCodeSchema, currencyCodeSchema } from "@/lib/countries";
import { getRates } from "@/lib/rates";
import { reportMoney } from "@/lib/report-money";
import { cn } from "@/lib/utils";
import { createServerSupabase } from "@/lib/supabase/server";

/** Every watched product and how its price has moved. Row-level security limits it to Max users. */
export async function WatchList() {
  const supabase = await createServerSupabase();
  const { data: watches } = await supabase.from("price_watches").select("report_id, product").order("created_at");
  if (!watches?.length) {
    return (
      <Card className="max-w-xl">
        <p className="mb-5">You&apos;re not watching anything yet. Open a report and start a price watch at the bottom.</p>
        <Button asChild>
          <Link href="/reports">Open research history</Link>
        </Button>
      </Card>
    );
  }

  const ids = watches.map((watch) => watch.report_id);
  const { data: snapshots } = await supabase
    .from("price_snapshots")
    .select("report_id, median_price")
    .in("report_id", ids)
    .order("checked_at");

  const [{ data: reports }, rates] = await Promise.all([
    supabase.from("reports").select("id, country:result->country, currency:result->currency").in("id", ids),
    getRates(),
  ]);
  const moneyOf = (reportId: string) => {
    const report = reports?.find(({ id }) => id === reportId);
    return reportMoney({ country: countryCodeSchema.parse(report?.country), currency: currencyCodeSchema.parse(report?.currency) }, rates);
  };

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {watches.map(({ report_id, product }) => (
        <li key={report_id}>
          <Link
            href={`/report/${report_id}#price-watch`}
            className={cn(CARD_LINK, "block h-full")}
          >
            <span className="block text-lg font-semibold first-letter:uppercase">{product}</span>
            <span className="mt-1 block text-muted">
              {describePriceChange((snapshots ?? []).filter((check) => check.report_id === report_id), moneyOf(report_id).format)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
