import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn, pluralise } from "@/lib/utils";

/** How much of this month's reports are left. */
export function ReportsMeter({ plan, left }: { plan: Plan; left: number }) {
  const total = PLANS[plan].reports;
  return (
    <div>
      <p className="mt-3 flex items-end gap-2">
        <span className="type-display text-5xl">{left}</span>
        <span>of {pluralise(total, "report")} left this month</span>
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
          className={cn("h-full rounded-full", left / total > 0.25 ? "bg-brand" : "bg-nogo")}
          style={{ width: `${(left / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
