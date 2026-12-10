import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn, formatPrice } from "@/lib/utils";
import { Reveal } from "./reveal";

const FEATURES: Record<Plan, string[]> = {
  free: [
    `${PLANS.free.reports} reports a month`,
    "GO, RISKY or NO-GO verdict",
    "Competitors, prices and demand",
    "A blurred preview of complaints and strategy",
  ],
  pro: [
    `${PLANS.pro.reports} full reports a month`,
    "Everything in Free",
    "What customers complain about, with quotes",
    "The price to launch at",
    "Your angle and three ad hooks",
    "Save competitors to one list",
  ],
  max: [
    `${PLANS.max.reports} full reports a month`,
    "Everything in Pro",
    "Estimated profit on every sale",
    "Price watch, checked every day",
    "PDF export",
  ],
};

/** The three plans, with Pro lifted in the middle. Each page supplies its own buttons. */
export function PlanCards({ actions }: { actions: Record<Plan, ReactNode> }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3 lg:items-center">
      <Reveal className="relative z-10">
        <PlanCard plan="free" className="bg-shelf">
          {actions.free}
        </PlanCard>
      </Reveal>
      <Reveal index={1}>
        <ProCard>{actions.pro}</ProCard>
      </Reveal>
      <Reveal index={2} className="relative z-10">
        <PlanCard plan="max" className="bg-panel text-on-panel">
          {actions.max}
        </PlanCard>
      </Reveal>
    </div>
  );
}

/** Pro, with the glow that marks it as the one to pick. */
export function ProCard({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-4 rounded-full bg-ticket/60 blur-3xl" />
      <div className="relative">
        <PlanCard
          plan="pro"
          className="ticket-shape bg-ticket text-on-ticket lg:py-12"
          note={`${formatPrice(PLANS.pro.priceUsd / PLANS.pro.reports)} a report, our lowest`}
        >
          {children}
        </PlanCard>
      </div>
    </div>
  );
}

type PlanCardProps = { plan: Plan; note?: string; className: string; children: ReactNode };

function PlanCard({ plan, note, className, children }: PlanCardProps) {
  const { name, priceUsd } = PLANS[plan];
  return (
    <section
      className={cn("flex flex-col p-6 transition-transform duration-200 hover:-translate-y-1.5 sm:p-8 lg:min-h-[29rem]", className)}
    >
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="mt-1 flex items-end gap-2">
        <span className="label-type text-6xl">${priceUsd}</span>
        {priceUsd > 0 && <span>a month</span>}
      </p>
      {note && <p className="mt-2 font-semibold">{note}</p>}
      <ul className="mt-5 mb-8 space-y-2">
        {FEATURES[plan].map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check aria-hidden className="mt-0.5 size-5 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}
