import type { Metadata } from "next";
import { UpgradeButton } from "@/components/app/upgrade-button";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { ReportsMeter } from "@/components/reports-meter";
import { Button } from "@/components/ui/button";
import { nextPlan, PLANS, reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const profile = await requireProfile();
  const { plan, email, quota_resets_at } = profile;
  return (
    <PageShell>
      <h1 className="label-type text-4xl sm:text-5xl">Account</h1>
      <div className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-2">
        <section className="bg-shelf p-5 sm:p-6">
          <h2 className="text-xl font-bold">{PLANS[plan].name} plan</h2>
          <ReportsMeter plan={plan} left={reportsLeft(profile)} />
          {Date.parse(quota_resets_at) > Date.now() && (
            <p className="mt-2 text-sm text-muted">Resets {formatDate(quota_resets_at)}</p>
          )}
          <div className="mt-5 space-y-2">
            {plan !== "max" && <UpgradeButton to={nextPlan(plan)} />}
            {plan !== "free" && <BillingButton variant="outline">Manage billing</BillingButton>}
          </div>
        </section>
        <section className="flex flex-col bg-shelf p-5 sm:p-6">
          <h2 className="text-xl font-bold">Signed in as</h2>
          <p className="mt-2 mb-5 break-words">{email}</p>
          <form action="/auth/signout" method="post" className="mt-auto">
            <Button variant="outline" className="w-full">
              Sign out
            </Button>
          </form>
        </section>
      </div>
    </PageShell>
  );
}
