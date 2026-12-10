import type { Metadata } from "next";
import { Faq } from "@/components/landing/faq";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { PageShell } from "@/components/page-shell";
import { planActions } from "@/components/plan-actions";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const current = (await getUser()) ? (await requireProfile()).plan : null;
  return (
    <PageShell className="pt-14">
      <h1 className="label-type text-5xl text-balance sm:text-6xl">Know before you stock it</h1>
      <div className="mt-10">
        <PlanCards actions={planActions(current)} />
      </div>
      <PlanComparison />
      <Faq />
    </PageShell>
  );
}
