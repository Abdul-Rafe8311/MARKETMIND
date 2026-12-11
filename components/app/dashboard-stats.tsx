import { CountUp } from "@/components/landing/count-up";
import { VERDICT_FILL } from "@/components/report/verdict-badge";
import { Card } from "@/components/ui/card";
import { StatTile } from "@/components/ui/stat-tile";
import { monthlyLimit, nextPlan, reportsLeft } from "@/lib/plans";
import type { ReportStats } from "@/lib/report-stats";
import { VERDICTS } from "@/lib/schemas/report";
import type { ProfileRow } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";
import { UpgradeButton } from "./upgrade-button";

export function DashboardStats({ profile, stats }: { profile: ProfileRow; stats: ReportStats }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[2.2fr_1.8fr]">
      <dl className="grid gap-4 sm:grid-cols-2">
        <StatTile
          label="Total reports"
          value={<CountUp to={stats.total} />}
          note={stats.total === 0 ? "Your first is waiting" : "Products researched"}
        />
        <ReportsLeft profile={profile} />
      </dl>
      <VerdictMix stats={stats} />
    </div>
  );
}

function ReportsLeft({ profile }: { profile: ProfileRow }) {
  const { plan, quota_resets_at } = profile;
  const left = reportsLeft(profile);
  const total = monthlyLimit(profile);
  const resets = Date.parse(quota_resets_at) > Date.now();
  return (
    <StatTile
      label="Reports left this month"
      value={
        <>
          <CountUp to={left} /> <span className="text-base font-normal text-muted normal-case font-stretch-normal">of {total}</span>
        </>
      }
      note={resets && `Resets ${formatDate(quota_resets_at)}`}
    >
      <div
        role="meter"
        aria-label="Reports left this month"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={left}
        className="h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className={cn("h-full rounded-full", left / total > 0.25 ? "bg-brand" : "bg-nogo")}
          style={{ width: `${(left / total) * 100}%` }}
        />
      </div>
      {plan !== "max" && (
        <div className="mt-4">
          <UpgradeButton to={nextPlan(plan)} />
        </div>
      )}
    </StatTile>
  );
}

function VerdictMix({ stats: { total, byVerdict } }: { stats: ReportStats }) {
  return (
    <Card>
      <h2 className="text-sm font-semibold text-muted">Your verdicts</h2>
      <div aria-hidden className="mt-4 flex h-4 gap-1 overflow-hidden rounded-full bg-line">
        {VERDICTS.map(
          (verdict) =>
            byVerdict[verdict] > 0 && (
              <span key={verdict} style={{ flexGrow: byVerdict[verdict] }} className={cn("animate-grow origin-left", VERDICT_FILL[verdict])} />
            ),
        )}
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        {VERDICTS.map((verdict) => (
          <div key={verdict}>
            <dt className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden className={cn("size-3 rounded-full", VERDICT_FILL[verdict])} />
              {verdict}
            </dt>
            <dd className="type-display mt-2 text-4xl">
              <CountUp to={byVerdict[verdict]} />
            </dd>
          </div>
        ))}
      </dl>
      {total === 0 && <p className="mt-3 text-sm text-muted">Fills in as you research products.</p>}
    </Card>
  );
}
