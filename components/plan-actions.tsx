import Link from "next/link";
import type { ReactNode } from "react";
import { includesPlan, PLANS, type PaidPlan } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { BillingButton } from "./billing-button";
import { Button } from "./ui/button";

/** The button under each plan, given the visitor's own plan. Null when signed out. */
export function planActions(current: Plan | null): Record<Plan, ReactNode> {
  return {
    free: <FreeAction current={current} />,
    pro: <PlanAction plan="pro" current={current} />,
    max: <PlanAction plan="max" current={current} />,
  };
}

function FreeAction({ current }: { current: Plan | null }) {
  if (current === "free") return <p>You&apos;re on this plan.</p>;
  if (current) return <BillingButton variant="outline">Cancel in billing</BillingButton>;
  return (
    <Button asChild variant="outline" className="w-full">
      <Link href="/signup">Start free</Link>
    </Button>
  );
}

type PlanActionProps = { plan: PaidPlan; current: Plan | null };

function PlanAction({ plan, current }: PlanActionProps) {
  const { name } = PLANS[plan];
  if (current === null) {
    return (
      <Button asChild className="w-full">
        <Link href="/login?next=/pricing">Log in to go {name}</Link>
      </Button>
    );
  }
  if (current === plan) return <BillingButton>Manage billing</BillingButton>;
  if (includesPlan(current, plan)) return <BillingButton>Switch to {name} in billing</BillingButton>;
  return (
    <BillingButton plan={plan}>
      Go {name}
    </BillingButton>
  );
}
