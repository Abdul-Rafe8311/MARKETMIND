import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingStatus } from "@/components/app/billing-status";
import { Card } from "@/components/ui/card";
import { BillingButton } from "@/components/billing-button";
import { PlanCards } from "@/components/landing/plan-cards";
import { PlanComparison } from "@/components/landing/plan-comparison";
import { PageShell } from "@/components/page-shell";
import { planActions } from "@/components/plan-actions";
import { ReportsMeter } from "@/components/reports-meter";
import { manualPlan, monthlyLimit, monthlyPrice, PLANS, reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const profile = await requireProfile();
  const { plan, quota_resets_at, stripe_customer_id } = profile;
  const left = reportsLeft(profile);
  const total = monthlyLimit(profile);
  const manual = manualPlan(profile);
  return (
    <PageShell>
      <h1 className="type-h1">Subscription</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card title="This month">
          <ReportsMeter total={total} left={left} />
          <p className="mt-2 text-sm text-muted">
            {total - left} used.
            {Date.parse(quota_resets_at) > Date.now() && ` Resets ${formatDate(quota_resets_at)}.`}
          </p>
        </Card>
        <Card title="Your plan">
          <p className="type-display mt-3 text-5xl">{PLANS[plan].name}</p>
          <p className="mt-2">
            {manual
              ? `Set by MarketMind${manual.until ? ` until ${formatDate(manual.until)}` : ""}. Nothing to pay.`
              : plan === "free"
                ? "Nothing to pay."
                : monthlyPrice(plan)}
          </p>
          {stripe_customer_id && plan !== "free" && (
            <Suspense>
              <BillingStatus customerId={stripe_customer_id} />
            </Suspense>
          )}
          {plan !== "free" && stripe_customer_id && (
            <>
              <BillingButton variant="outline" className="mt-5 max-w-56">
                Manage billing
              </BillingButton>
              <p className="mt-2 text-sm text-muted">Change your card, see invoices, switch plan or cancel.</p>
            </>
          )}
        </Card>
      </div>
      <div id="plans" className="mt-12 scroll-mt-8">
        <h2 className="type-h2 mb-6">Plans</h2>
        <PlanCards actions={planActions(plan)} />
      </div>
      <div className="mt-20">
        <PlanComparison />
      </div>
    </PageShell>
  );
}
