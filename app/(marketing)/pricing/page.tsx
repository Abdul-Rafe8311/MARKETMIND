import type { Metadata } from "next";
import Link from "next/link";
import { BillingButton } from "@/components/billing-button";
import { Faq } from "@/components/landing/faq";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { includesPlan, PLANS, type PaidPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";
import type { Plan } from "@/lib/supabase/types";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const current = (await getUser()) ? (await requireProfile()).plan : null;
  return (
    <PageShell className="pt-14">
      <h1 className="label-type text-5xl text-balance sm:text-6xl">Know before you stock it</h1>
      <div className="mt-10">
        <PlanCards
          actions={{
            free: <FreeAction current={current} />,
            pro: <PlanAction plan="pro" current={current} />,
            max: <PlanAction plan="max" current={current} variant="ticket" />,
          }}
        />
      </div>
      <PlanComparison />
      <Faq />
    </PageShell>
  );
}

function FreeAction({ current }: { current: Plan | null }) {
  if (current === "free") return <p>You&apos;re on this plan.</p>;
  if (current) return <p>Included in your plan.</p>;
  return (
    <Button asChild variant="outline" className="w-full">
      <Link href="/login">Start free</Link>
    </Button>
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
