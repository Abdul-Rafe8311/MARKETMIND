import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { CARD_SHAPE } from "@/components/ui/card";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const FEATURES: Record<Plan, string[]> = {
  free: [`${PLANS.free.reports} reports a month`, "Basic GO, RISKY or NO-GO verdict", "Limited report details"],
  pro: [
    `${PLANS.pro.reports} reports a month`,
    "Full reports, with complaints and strategy",
    "Amazon data, rival by rival",
    "Saved reports and competitors",
  ],
  max: [
    `${PLANS.max.reports} reports a month`,
    "Everything in Pro",
    "Profit margin analysis",
    "TikTok trend data",
    "Daily price watch",
    "PDF export",
  ],
};

/** The three plans, with Pro lifted in the middle. Each page supplies its own buttons. */
export function PlanCards({ actions }: { actions: Record<Plan, ReactNode> }) {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-3 lg:items-center">
        <div>
          <PlanCard plan="free">{actions.free}</PlanCard>
        </div>
        <div className="relative">
          <div aria-hidden className="absolute inset-4 rounded-full bg-brand/35 blur-3xl" />
          <PlanCard plan="pro" recommended>
            {actions.pro}
          </PlanCard>
        </div>
        <div>
          <PlanCard plan="max">{actions.max}</PlanCard>
        </div>
      </div>
      <p className="mt-6 text-muted">Every plan&apos;s verdict draws on Google Shopping, Amazon, TikTok and reviews.</p>
    </>
  );
}

type PlanCardProps = { plan: Plan; recommended?: boolean; children: ReactNode };

function PlanCard({ plan, recommended = false, children }: PlanCardProps) {
  const { name, priceUsd } = PLANS[plan];
  return (
    <section
      className={cn(
        CARD_SHAPE,
        "relative flex flex-col sm:p-9 lg:min-h-[33rem]",
        recommended ? "tone-brand lg:min-h-[37rem]" : "tone-light",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="type-h3">{name}</h3>
        {recommended && <Badge tone="brand">Recommended</Badge>}
      </div>
      <p className="mt-5 flex items-end gap-2">
        <span className="type-display text-7xl">${priceUsd}</span>
        <span className="pb-1 text-muted">a month</span>
      </p>
      <ul className="mt-8 mb-10 space-y-3 leading-snug">
        {FEATURES[plan].map((feature) => (
          <li key={feature} className="flex gap-3">
            <Check aria-hidden className="size-5 shrink-0 text-brand" strokeWidth={2.75} />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}
