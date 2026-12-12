import type { ReactNode } from "react";
import { PageHero } from "@/components/ui/section";
import { amazonFallbackNote, type CountryCode } from "@/lib/countries";
import type { Market } from "@/lib/schemas/report";
import type { Verdict } from "@/lib/supabase/types";
import { formatCount } from "@/lib/utils";
import { Price } from "./currency-context";
import { CountryBadge } from "./country-badge";
import { VerdictCard } from "./verdict-card";

type ReportHeroProps = {
  title: string;
  date: string;
  market: Market;
  country: CountryCode;
  verdict: Verdict;
  score: number;
  reason: string;
  before?: ReactNode;
  /** Buttons beside the facts. */
  actions?: ReactNode;
};

/** What the report is about, and the answer. */
export function ReportHero({ title, date, market, country, verdict, score, reason, before, actions }: ReportHeroProps) {
  const facts: { key: string; text: ReactNode }[] = [
    { key: "date", text: `Researched ${date}` },
    { key: "price", text: <>Typically <Price value={market.medianPrice} /></> },
    { key: "listings", text: `${formatCount(market.competitorCount)} listings found` },
    { key: "country", text: <CountryBadge country={country} /> },
  ];
  const fallbackNote = amazonFallbackNote(country);
  return (
    <PageHero title={`${title}: should you sell it?`} before={before}>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
          {facts.map(({ key, text }) => (
            <li key={key}>{text}</li>
          ))}
        </ul>
        {actions}
      </div>
      {fallbackNote && <p className="mt-3 text-sm text-muted">{fallbackNote}</p>}
      <section id="verdict" aria-label="Verdict" className="mt-8 animate-rise scroll-mt-40 pb-8">
        <VerdictCard verdict={verdict} score={score} reason={reason} />
      </section>
    </PageHero>
  );
}
