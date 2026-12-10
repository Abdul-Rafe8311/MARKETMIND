import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { BillingButton } from "@/components/billing-button";
import { PLANS } from "@/lib/plans";
import { cn, pluralise } from "@/lib/utils";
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
      <div className="relative grid overflow-hidden rounded-2xl border border-edge bg-card">
        <div aria-hidden className="col-start-1 row-start-1 grid content-start gap-8 p-6 blur-[6px] select-none sm:grid-cols-[14rem_1fr] sm:p-8">
          <PlaceholderTicket />
          <PlaceholderThemes />
        </div>
        <div className="col-start-1 row-start-1 grid place-items-center bg-gradient-to-b from-paper/20 to-paper/90 p-4 py-10 sm:p-12">
          <div className="ticket-shape w-full max-w-lg bg-panel p-6 text-on-panel sm:p-8">
            <Lock aria-hidden className="size-7 text-ticket" />
            <p className="label-type mt-3 text-3xl text-balance sm:text-4xl">See what customers hate, and what to charge</p>
            <ul className="mt-4 space-y-2">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex gap-2">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-ticket" />
                  {benefit}
                </li>
              ))}
            </ul>
            <BillingButton plan="pro" reportId={reportId} variant="ticket" className="mt-6">
              Unlock with Pro, ${PLANS.pro.priceUsd}/mo
            </BillingButton>
            <p className="mt-3 text-sm">
              {PLANS.pro.reports} full reports a month, this one included. Cancel any time.{" "}
              <Link href="/pricing" className="underline underline-offset-4">
                Compare plans
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}

const BENEFITS = [
  "Every complaint and praise, with real quotes",
  "The price to launch at",
  "Your angle, plus three hooks for your ads",
];

/** The shape of the suggested-price ticket, with no price in it. */
function PlaceholderTicket() {
  return (
    <div className="ticket-shape space-y-4 self-start bg-ticket text-on-ticket p-5">
      <div className="h-3 w-1/2 bg-ink/50" />
      <div className="h-10 w-4/5 bg-ink" />
      <div className="h-3 bg-ink/50" />
      <div className="h-3 w-2/3 bg-ink/50" />
    </div>
  );
}

const THEME_WIDTHS = ["w-1/2", "w-2/5", "w-3/5", "w-1/3", "w-1/2"];

function PlaceholderThemes() {
  return (
    <div className="space-y-6">
      {THEME_WIDTHS.map((width, index) => (
        <div key={index} className="space-y-2">
          <div className={cn("h-4 bg-ink/70", width)} />
          <div className="h-3 bg-ink/25" />
          <div className="h-3 w-5/6 bg-ink/25" />
        </div>
      ))}
    </div>
  );
}
