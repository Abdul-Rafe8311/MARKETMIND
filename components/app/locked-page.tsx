import { Lock } from "lucide-react";
import type { PaidPlan } from "@/lib/plans";
import { UpgradeButton } from "./upgrade-button";

/** Stands in for a page the current plan doesn't include. */
export function LockedPage({ plan, title, children }: { plan: PaidPlan; title: string; children: string }) {
  return (
    <div className="ticket-shape max-w-xl bg-ticket p-6 text-on-ticket sm:p-8">
      <Lock aria-hidden className="size-7" />
      <p className="label-type mt-4 text-3xl text-balance">{title}</p>
      <p className="mt-2 mb-5">{children}</p>
      <div className="max-w-xs">
        <UpgradeButton to={plan} />
      </div>
    </div>
  );
}
