import { Lock } from "lucide-react";
import { CARD_SHAPE } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PaidPlan } from "@/lib/plans";
import { UpgradeButton } from "./upgrade-button";

/** Stands in for a page the current plan doesn't include. */
export function LockedPage({ plan, title, children }: { plan: PaidPlan; title: string; children: string }) {
  return (
    <div className={cn("tone-brand max-w-xl", CARD_SHAPE)}>
      <Lock aria-hidden className="size-7" />
      <p className="type-h3 mt-4">{title}</p>
      <p className="mt-2 mb-5">{children}</p>
      <div className="max-w-xs">
        <UpgradeButton to={plan} />
      </div>
    </div>
  );
}
