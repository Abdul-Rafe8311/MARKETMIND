import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ScoreRing } from "@/components/report/score-ring";
import { Thumbnail } from "@/components/report/thumbnail";
import { VERDICT_TEXT, VerdictBadge } from "@/components/report/verdict-badge";
import { CARD_LINK } from "@/components/ui/card";
import { countryOf } from "@/lib/countries";
import type { ReportSummary } from "@/lib/report-summary";
import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const CARD =
  cn(CARD_LINK, "group flex h-full min-h-36 flex-col justify-between gap-4");

export function ReportCard({ report }: { report: ReportSummary }) {
  const { id, title, date, detail, image, verdict, score, suggestedPrice, country } = report;
  const researched = countryOf(country);
  return (
    <Link href={`/report/${id}`} className={CARD}>
      <span className="flex items-start gap-4">
        <Thumbnail src={image} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-lg leading-tight font-semibold break-words">{title}</span>
          <span className="mt-1 block text-sm text-muted">Finished {date}</span>
        </span>
        <span className={cn("flex shrink-0 flex-col items-center gap-1", VERDICT_TEXT[verdict])}>
          <ScoreRing score={score} className="size-16" />
          <span className="type-display text-xl">{verdict}</span>
        </span>
      </span>
      <span className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <span className="text-sm">
          {suggestedPrice !== null && <span className="block font-semibold">Sell it for {suggestedPrice}</span>}
          <span className="text-muted">{detail}</span>
          <span className="mt-1 block text-muted">
            <span aria-hidden>{researched.flag} </span>Researched for: {researched.name}
          </span>
        </span>
        <span className="inline-flex min-h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-on-brand">
          View report
        </span>
      </span>
    </Link>
  );
}

/** A public sample, for people with no reports of their own yet. */
export function SampleCard({ slug, name, verdict, score }: { slug: string; name: string; verdict: Verdict; score: number }) {
  return (
    <Link href={`/sample/${slug}`} className={CARD}>
      <span className="flex items-start justify-between gap-4">
        <span className="text-lg leading-tight font-semibold">{name}</span>
        <VerdictBadge verdict={verdict} score={score} />
      </span>
      <span className="flex items-center gap-2 text-sm font-semibold">
        Read the sample
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
