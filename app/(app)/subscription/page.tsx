import type { Metadata } from "next";
import { Panel } from "@/components/app/panel";
import { BillingButton } from "@/components/billing-button";
import { PlanCards } from "@/components/landing/plan-cards";
import { PageShell } from "@/components/page-shell";
import { planActions } from "@/components/plan-actions";
import { ReportsMeter } from "@/components/reports-meter";
import { PLANS, reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const profile = await requireProfile();
  const { plan, quota_resets_at } = profile;
  return (
    <PageShell>
      <h1 className="label-type text-4xl sm:text-5xl">Subscription</h1>
      <Panel title={`You're on ${PLANS[plan].name}`} className="mt-6 max-w-md">
        <ReportsMeter plan={plan} left={reportsLeft(profile)} />
        {Date.parse(quota_resets_at) > Date.now() && <p className="mt-2 text-sm text-muted">Resets {formatDate(quota_resets_at)}</p>}
        {plan !== "free" && (
          <BillingButton variant="outline" className="mt-5">
            Manage billing
          </BillingButton>
        )}
      </Panel>
      <div className="mt-14">
        <PlanCards actions={planActions(plan)} />
      </div>
    </PageShell>
  );
}
