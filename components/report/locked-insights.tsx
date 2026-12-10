import Link from "next/link";
import { BillingButton } from "@/components/billing-button";
import { monthlyPrice, PLANS } from "@/lib/plans";
import { pluralise } from "@/lib/utils";
import { Section } from "./section";

type LockedInsightsProps = { reportId: string; complaintCount: number; praiseCount: number };

/**
 * The paywall. The blurred shapes are decoration: the real content is never
 * sent to a free user (see the report_insights policy).
 */
export function LockedInsights({ reportId, complaintCount, praiseCount }: LockedInsightsProps) {
  const found =
    complaintCount + praiseCount > 0
      ? `We found ${pluralise(complaintCount, "complaint")} and ${pluralise(praiseCount, "praise")} in customer reviews.`
      : "Your pricing and ad strategy are ready.";

  return (
    <Section id="strategy" title="How to beat them" intro={found}>
      <div className="relative overflow-hidden bg-shelf">
        <div aria-hidden className="grid gap-8 p-6 blur-sm select-none sm:grid-cols-2">
          <PlaceholderText />
          <PlaceholderText />
        </div>
        <div className="bg-ink p-6 text-paper sm:p-8">
          <p className="label-type text-3xl">See what customers hate, and what to charge</p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li>Every complaint and praise, with real quotes</li>
            <li>The price to launch at</li>
            <li>Your angle, plus three hooks for your ads</li>
          </ul>
          <BillingButton plan="pro" reportId={reportId} variant="ticket" className="mt-5 max-w-sm">
            Unlock this report, {monthlyPrice("pro")}
          </BillingButton>
          <p className="mt-3 text-sm">
            Includes {PLANS.pro.reports} reports a month. Resets monthly. Cancel any time.{" "}
            <Link href="/pricing" className="underline underline-offset-4">
              Compare Pro and Max
            </Link>
          </p>
        </div>
      </div>
    </Section>
  );
}

const LINE_WIDTHS = ["w-1/2", "w-full", "w-11/12", "w-4/5", "w-full", "w-2/3"];

function PlaceholderText() {
  return (
    <div className="space-y-3">
      {LINE_WIDTHS.map((width, index) => (
        <div key={index} className={`h-4 bg-ink/30 ${width}`} />
      ))}
    </div>
  );
}
