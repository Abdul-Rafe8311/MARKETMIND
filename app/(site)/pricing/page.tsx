import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { PRO_PRICE_USD, REPORT_LIMITS } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing" };

const FREE_FEATURES = ["1 report", "GO, RISKY or NO-GO verdict", "Competitors, prices and demand"];
const PRO_FEATURES = [
  `${REPORT_LIMITS.pro} reports a month`,
  "Everything in Free",
  "What customers complain about, with quotes",
  "The price to launch at, and your profit per sale",
  "Your angle and three ad hooks",
  "Every report saved",
];
const QUESTIONS = [
  {
    question: "What if I cancel?",
    answer:
      "You keep Pro until the end of the month you paid for. After that your verdicts stay, and complaints and strategy lock again.",
  },
  {
    question: "Does a failed report use a credit?",
    answer: "No. If the research doesn't finish, the credit comes straight back.",
  },
  {
    question: "Do you show how much competitors sell?",
    answer: "No, because stores don't publish it. We show review counts, which are a fair sign of demand.",
  },
];

export default async function PricingPage() {
  const plan = (await getUser()) ? (await requireProfile()).plan : null;
  return (
    <PageShell>
      <h1 className="label-type text-5xl text-balance sm:text-6xl">Know before you stock it</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-[2fr_3fr]">
        <PlanColumn name="Free" price="$0" features={FREE_FEATURES} className="bg-shelf">
          {plan === null && (
            <Button asChild variant="outline" className="w-full">
              <Link href="/login">Start free</Link>
            </Button>
          )}
          {plan === "free" && <p>You&apos;re on this plan.</p>}
        </PlanColumn>
        <PlanColumn
          name="Pro"
          price={`$${PRO_PRICE_USD}`}
          period="a month"
          features={PRO_FEATURES}
          className="ticket-shape bg-ticket"
        >
          <ProAction plan={plan} />
        </PlanColumn>
      </div>
      <dl className="mt-14 grid gap-8 md:grid-cols-3">
        {QUESTIONS.map(({ question, answer }) => (
          <div key={question}>
            <dt className="text-lg font-bold">{question}</dt>
            <dd className="mt-1">{answer}</dd>
          </div>
        ))}
      </dl>
    </PageShell>
  );
}

function ProAction({ plan }: { plan: Plan | null }) {
  if (plan === "pro") return <BillingButton action="portal">Manage billing</BillingButton>;
  if (plan === "free") return <BillingButton action="checkout">Go Pro</BillingButton>;
  return (
    <Button asChild className="w-full">
      <Link href="/login?next=/pricing">Sign in to go Pro</Link>
    </Button>
  );
}

type PlanColumnProps = {
  name: string;
  price: string;
  period?: string;
  features: string[];
  className: string;
  children: ReactNode;
};

function PlanColumn({ name, price, period, features, className, children }: PlanColumnProps) {
  return (
    <section className={cn("flex flex-col p-6 sm:p-8", className)}>
      <h2 className="text-xl font-bold">{name}</h2>
      <p className="mt-1 flex items-end gap-2">
        <span className="label-type text-6xl">{price}</span>
        {period && <span>{period}</span>}
      </p>
      <ul className="mt-5 mb-8 space-y-2">
        {features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check aria-hidden className="mt-0.5 size-5 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}
