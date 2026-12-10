import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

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
        <Reveal>
          <PlanCard plan="free">{actions.free}</PlanCard>
        </Reveal>
        <Reveal index={1} className="relative">
          <div aria-hidden className="absolute inset-4 rounded-full bg-ticket/60 blur-3xl" />
          <PlanCard plan="pro" recommended>
            {actions.pro}
          </PlanCard>
        </Reveal>
        <Reveal index={2}>
          <PlanCard plan="max">{actions.max}</PlanCard>
        </Reveal>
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
        "relative flex flex-col rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1.5 sm:p-9 lg:min-h-[35rem]",
        recommended ? "bg-ticket text-on-ticket lg:min-h-[39rem]" : "border border-edge bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-2xl font-semibold tracking-tight">{name}</h3>
        {recommended && <span className="rounded-full bg-on-ticket px-3 py-1 text-sm font-semibold text-ticket">Recommended</span>}
      </div>
      <p className="mt-5 flex items-end gap-2">
        <span className="display-type text-7xl">${priceUsd}</span>
        <span className={cn("pb-1.5", !recommended && "text-muted")}>a month</span>
      </p>
      <ul className="mt-8 mb-10 space-y-3 text-lg leading-snug">
        {FEATURES[plan].map((feature) => (
          <li key={feature} className="flex gap-3">
            <Check aria-hidden className={cn("mt-0.5 size-5 shrink-0", !recommended && "text-glow")} strokeWidth={2.75} />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}
