import { BillingButton } from "@/components/billing-button";
import { monthlyPrice, PLANS, type PaidPlan } from "@/lib/plans";

export function UpgradeButton({ to }: { to: PaidPlan }) {
  return (
    <BillingButton plan={to}>
      Go {PLANS[to].name}, {monthlyPrice(to)}
    </BillingButton>
  );
}
