import type { ReactNode } from "react";
import { PageHero } from "@/components/ui/section";
import type { Market } from "@/lib/schemas/report";
import type { Verdict } from "@/lib/supabase/types";
import { formatCount, formatPrice } from "@/lib/utils";
import { VerdictCard } from "./verdict-card";

type ReportHeroProps = {
  title: string;
  date: string;
  market: Market;
  verdict: Verdict;
  score: number;
  reason: string;
  before?: ReactNode;
  /** Buttons beside the facts. */
  actions?: ReactNode;
};

/** What the report is about, and the answer. */
export function ReportHero({ title, date, market, verdict, score, reason, before, actions }: ReportHeroProps) {
  const facts = [
    `Researched ${date}`,
    `Typically ${formatPrice(market.medianPrice)}`,
    `${formatCount(market.competitorCount)} listings found`,
  ];
  return (
    <PageHero title={`${title}: should you sell it?`} before={before}>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        {actions}
      </div>
      <section id="verdict" aria-label="Verdict" className="mt-8 animate-rise scroll-mt-40 pb-8">
        <VerdictCard verdict={verdict} score={score} reason={reason} />
      </section>
    </PageHero>
  );
}
