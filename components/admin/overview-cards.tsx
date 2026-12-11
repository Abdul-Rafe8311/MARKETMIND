import { PLANS } from "@/lib/plans";
import type { Overview } from "@/lib/admin/users";
import { formatCount, formatPrice } from "@/lib/utils";
import { ADMIN_CARD } from "./admin-ui";

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className={ADMIN_CARD}>
      <dt className="text-sm font-semibold text-muted">{label}</dt>
      <dd className="type-display mt-2 text-4xl">{value}</dd>
      {note && <dd className="mt-2 text-sm text-muted">{note}</dd>}
    </div>
  );
}

export function OverviewCards({ overview }: { overview: Overview }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label="Users" value={formatCount(overview.total_users)} />
      <div className={ADMIN_CARD}>
        <dt className="text-sm font-semibold text-muted">Users by plan</dt>
        <dd className="mt-2 grid grid-cols-3 gap-2">
          {(["free", "pro", "max"] as const).map((plan) => (
            <span key={plan}>
              <span className="type-display block text-3xl">{formatCount(overview[plan])}</span>
              <span className="text-sm text-muted">{PLANS[plan].name}</span>
            </span>
          ))}
        </dd>
      </div>
      <Tile label="Reports this month" value={formatCount(overview.reports_this_month)} />
      <Tile label="Apify cost this month" value={formatPrice(overview.apify_usd_this_month)} note="Estimate. Only Apify is priced." />
    </dl>
  );
}
