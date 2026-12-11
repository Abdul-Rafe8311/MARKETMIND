import type { Metadata } from "next";
import { Faq } from "@/components/landing/faq";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { planActions } from "@/components/plan-actions";
import { PageHero, Section } from "@/components/ui/section";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const current = (await getUser()) ? (await requireProfile()).plan : null;
  return (
    <main>
      <PageHero title="Know before you stock it" intro="Start free. Upgrade when you want the complaints, the launch price and the ads." />
      <Section tone="blush">
        <PlanCards actions={planActions(current)} />
      </Section>
      <Section>
        <PlanComparison />
      </Section>
      <Section tone="blush">
        <Faq />
      </Section>
    </main>
  );
}
