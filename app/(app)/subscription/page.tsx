import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingStatus } from "@/components/app/billing-status";
import { Panel } from "@/components/app/panel";
import { BillingButton } from "@/components/billing-button";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { PageShell } from "@/components/page-shell";
import { planActions } from "@/components/plan-actions";
import { ReportsMeter } from "@/components/reports-meter";
import { monthlyPrice, PLANS, reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const profile = await requireProfile();
  const { plan, quota_resets_at, stripe_customer_id } = profile;
  const left = reportsLeft(profile);
  return (
    <PageShell>
      <h1 className="label-type text-4xl sm:text-5xl">Subscription</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel title="This month">
          <ReportsMeter plan={plan} left={left} />
          <p className="mt-2 text-sm text-muted">
            {PLANS[plan].reports - left} used.
            {Date.parse(quota_resets_at) > Date.now() && ` Resets ${formatDate(quota_resets_at)}.`}
          </p>
        </Panel>
        <Panel title="Your plan">
          <p className="label-type mt-3 text-5xl">{PLANS[plan].name}</p>
          <p className="mt-2">{plan === "free" ? "Nothing to pay." : monthlyPrice(plan)}</p>
          {stripe_customer_id && plan !== "free" && (
            <Suspense>
              <BillingStatus customerId={stripe_customer_id} />
            </Suspense>
          )}
          {plan !== "free" && (
            <>
              <BillingButton variant="outline" className="mt-5 max-w-56">
                Manage billing
              </BillingButton>
              <p className="mt-2 text-sm text-muted">Change your card, see invoices, switch plan or cancel.</p>
            </>
          )}
        </Panel>
      </div>
      <div id="plans" className="mt-12 scroll-mt-8">
        <h2 className="label-type mb-6 text-4xl">Plans</h2>
        <PlanCards actions={planActions(plan)} />
      </div>
      <PlanComparison />
    </PageShell>
  );
}
