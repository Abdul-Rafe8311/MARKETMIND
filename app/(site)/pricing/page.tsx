import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { includesPlan, PLANS, type PaidPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing" };

const FREE_FEATURES = [
  `${PLANS.free.reports} reports a month`,
  "GO, RISKY or NO-GO verdict",
  "Competitors, prices and demand",
  "A blurred preview of complaints and strategy",
];
const PRO_FEATURES = [
  `${PLANS.pro.reports} full reports a month`,
  "Everything in Free",
  "What customers complain about, with quotes",
  "The price to launch at",
  "Your angle and three ad hooks",
  "Every report saved",
];
const MAX_FEATURES = [
  `${PLANS.max.reports} full reports a month`,
  "Everything in Pro",
  "Estimated profit on every sale",
  "Price watch, checked every day",
  "PDF export",
];
const QUESTIONS = [
  {
    question: "What if I cancel?",
    answer:
      "You keep your plan until the end of the month you paid for. After that your verdicts stay, and complaints and strategy lock again.",
  },
  {
    question: "Do failed reports count?",
    answer: "No. If the research doesn't finish, you get that report back.",
  },
  {
    question: "Do you show how much competitors sell?",
    answer: "No, because stores don't publish it. We show review counts, which are a fair sign of demand.",
  },
];

export default async function PricingPage() {
  const current = (await getUser()) ? (await requireProfile()).plan : null;
  return (
    <PageShell>
      <h1 className="label-type text-5xl text-balance sm:text-6xl">Know before you stock it</h1>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <PlanColumn plan="free" features={FREE_FEATURES} className="bg-shelf">
          {current === null && (
            <Button asChild variant="outline" className="w-full">
              <Link href="/login">Start free</Link>
            </Button>
          )}
          {current === "free" && <p>You&apos;re on this plan.</p>}
        </PlanColumn>
        <PlanColumn plan="pro" features={PRO_FEATURES} className="ticket-shape bg-ticket">
          <PlanAction plan="pro" current={current} />
        </PlanColumn>
        <PlanColumn plan="max" features={MAX_FEATURES} className="bg-ink text-paper">
          <PlanAction plan="max" current={current} variant="ticket" />
        </PlanColumn>
      </div>
      <dl className="mt-14 grid gap-8 md:grid-cols-3">
        {QUESTIONS.map(({ question, answer }) => (
          <div key={question}>
            <dt className="text-lg font-bold">{question}</dt>
            <dd className="mt-1">{answer}</dd>
          </div>
        ))}
      </dl>
    </PageShell>
  );
}

type PlanActionProps = { plan: PaidPlan; current: Plan | null; variant?: "ticket" };

function PlanAction({ plan, current, variant }: PlanActionProps) {
  const { name } = PLANS[plan];
  if (current === null) {
    return (
      <Button asChild variant={variant} className="w-full">
        <Link href="/login?next=/pricing">Sign in to go {name}</Link>
      </Button>
    );
  }
  if (current === plan) return <BillingButton variant={variant}>Manage billing</BillingButton>;
  if (includesPlan(current, plan)) return <p>Included in your plan.</p>;
  return (
    <BillingButton plan={plan} variant={variant}>
      Go {name}
    </BillingButton>
  );
}

type PlanColumnProps = { plan: Plan; features: string[]; className: string; children: ReactNode };

function PlanColumn({ plan, features, className, children }: PlanColumnProps) {
  const { name, priceUsd } = PLANS[plan];
  return (
    <section className={cn("flex flex-col p-6 sm:p-8", className)}>
      <h2 className="text-xl font-bold">{name}</h2>
      <p className="mt-1 flex items-end gap-2">
        <span className="label-type text-6xl">${priceUsd}</span>
        {priceUsd > 0 && <span>a month</span>}
      </p>
      <ul className="mt-5 mb-8 space-y-2">
        {features.map((feature) => (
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
