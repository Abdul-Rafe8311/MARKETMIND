import { BillingButton } from "@/components/billing-button";
import { monthlyPrice, PLANS } from "@/lib/plans";
import { Section } from "./section";

/** What a Pro user would gain on Max, shown at the end of a full report. */
export function MaxOffer({ reportId }: { reportId: string }) {
  return (
    <Section title="Go further with Max">
      <div className="rounded-xl border border-edge bg-card p-6 sm:p-8">
        <ul className="list-disc space-y-1 pl-5">
          <li>Your profit per sale on new reports, estimated from AliExpress supplier prices</li>
          <li>Price watch, which checks what competitors charge every day</li>
          <li>PDF export, plus {PLANS.max.reports} reports a month</li>
        </ul>
        <BillingButton plan="max" reportId={reportId} className="mt-5 max-w-sm">
          Go Max, {monthlyPrice("max")}
        </BillingButton>
      </div>
    </Section>
  );
}
