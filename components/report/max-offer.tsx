import { Check } from "lucide-react";
import { BillingButton } from "@/components/billing-button";
import { Card } from "@/components/ui/card";
import { Section, SectionHeader } from "@/components/ui/section";
import { monthlyPrice, PLANS } from "@/lib/plans";

const BENEFITS = [
  "Your profit per sale on new reports, estimated from AliExpress supplier prices",
  "Price watch, which checks what competitors charge every day",
  `PDF export, plus ${PLANS.max.reports} reports a month`,
];

/** What a Pro user would gain on Max, shown at the end of a full report. */
export function MaxOffer({ reportId }: { reportId: string }) {
  return (
    <Section tone="blush">
      <SectionHeader title="Go further with Max" />
      <Card className="max-w-2xl sm:p-8">
        <ul className="space-y-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex gap-3">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2.75} />
              {benefit}
            </li>
          ))}
        </ul>
        <BillingButton plan="max" reportId={reportId} className="mt-6 max-w-sm">
          Go Max, {monthlyPrice("max")}
        </BillingButton>
      </Card>
    </Section>
  );
}
