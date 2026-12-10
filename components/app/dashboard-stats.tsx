import { CountUp } from "@/components/landing/count-up";
import { VERDICT_FILL } from "@/components/report/verdict-badge";
import { nextPlan, PLANS, reportsLeft } from "@/lib/plans";
import type { ReportStats } from "@/lib/report-stats";
import { VERDICTS } from "@/lib/schemas/report";
import type { ProfileRow } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";
import { Panel } from "./panel";
import { UpgradeButton } from "./upgrade-button";

export function DashboardStats({ profile, stats }: { profile: ProfileRow; stats: ReportStats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1.7fr]">
      <Panel title="Total reports">
        <p className="label-type mt-3 text-6xl">
          <CountUp to={stats.total} />
        </p>
        <p className="mt-2 text-sm text-muted">{stats.total === 0 ? "Your first is waiting" : "Products researched"}</p>
      </Panel>
      <ReportsLeft profile={profile} />
      <VerdictMix stats={stats} />
    </div>
  );
}

function ReportsLeft({ profile }: { profile: ProfileRow }) {
  const { plan, quota_resets_at } = profile;
  const left = reportsLeft(profile);
  const total = PLANS[plan].reports;
  return (
    <Panel title="Reports left this month">
      <p className="mt-3 flex items-end gap-2">
        <span className="label-type text-6xl">
          <CountUp to={left} />
        </span>
        <span className="text-muted">of {total}</span>
      </p>
      <div
        role="meter"
        aria-label="Reports left this month"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={left}
        className="mt-3 h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className={cn("h-full rounded-full", left / total > 0.25 ? "bg-ticket" : "bg-nogo")}
          style={{ width: `${(left / total) * 100}%` }}
        />
      </div>
      {Date.parse(quota_resets_at) > Date.now() && (
        <p className="mt-2 text-sm text-muted">Resets {formatDate(quota_resets_at)}</p>
      )}
      {plan !== "max" && (
        <div className="mt-4">
          <UpgradeButton to={nextPlan(plan)} />
        </div>
      )}
    </Panel>
  );
}

function VerdictMix({ stats: { total, byVerdict } }: { stats: ReportStats }) {
  return (
    <Panel title="Your verdicts" className="sm:col-span-2 lg:col-span-1">
      <div aria-hidden className="mt-4 flex h-6 gap-1 overflow-hidden rounded-md bg-line">
        {VERDICTS.map(
          (verdict) =>
            byVerdict[verdict] > 0 && (
              <span key={verdict} style={{ flexGrow: byVerdict[verdict] }} className={cn("animate-grow origin-left", VERDICT_FILL[verdict])} />
            ),
        )}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {VERDICTS.map((verdict) => (
          <div key={verdict}>
            <dt className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden className={cn("size-3 rounded-sm", VERDICT_FILL[verdict])} />
              {verdict}
            </dt>
            <dd className="label-type mt-1 text-4xl">
              <CountUp to={byVerdict[verdict]} />
            </dd>
          </div>
        ))}
      </dl>
      {total === 0 && <p className="mt-3 text-sm text-muted">Fills in as you research products.</p>}
    </Panel>
  );
}
