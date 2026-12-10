import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { ScoreRing } from "@/components/report/score-ring";
import { VERDICT_TEXT, VerdictBadge } from "@/components/report/verdict-badge";
import { productTitle, reportTitle } from "@/lib/report-title";
import { reportResultSchema } from "@/lib/schemas/report";
import type { ReportRow, Verdict } from "@/lib/supabase/types";
import { cn, formatDate, formatPrice, pluralise } from "@/lib/utils";

export type ReportSummary = Pick<ReportRow, "id" | "query" | "result" | "status" | "verdict" | "score" | "created_at">;

const CARD =
  "ticket-shape group flex h-full min-h-36 flex-col justify-between gap-4 bg-shelf p-5 pr-7 transition duration-200 hover:-translate-y-0.5 hover:bg-line/70";

export function ReportCard({ report }: { report: ReportSummary }) {
  return (
    <Link href={`/report/${report.id}`} className={CARD}>
      <span className="flex items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="line-clamp-2 text-lg leading-tight font-bold break-words">{reportTitle(report)}</span>
          <span className="mt-1 block text-sm text-muted">{formatDate(report.created_at)}</span>
        </span>
        {report.verdict && report.score !== null && (
          <span className={cn("flex shrink-0 flex-col items-center gap-1", VERDICT_TEXT[report.verdict])}>
            <ScoreRing score={report.score} className="size-16" />
            <span className="label-type text-xl">{report.verdict}</span>
          </span>
        )}
      </span>
      <CardFooter report={report} />
    </Link>
  );
}

function CardFooter({ report }: { report: ReportSummary }) {
  if (report.status === "running") {
    return (
      <span className="flex items-center gap-2 font-semibold">
        <Loader2 aria-hidden className="size-5 animate-spin" />
        Researching, watch it live
      </span>
    );
  }
  const result = reportResultSchema.safeParse(report.result);
  if (!result.success) return <span className="text-muted">Didn&apos;t finish, so it wasn&apos;t counted</span>;
  const { competitorCount, minPrice, maxPrice } = result.data.market;
  return (
    <span className="text-sm">
      {pluralise(competitorCount, "listing")}, {formatPrice(minPrice)} to {formatPrice(maxPrice)}
    </span>
  );
}

/** A public sample, for people with no reports of their own yet. */
export function SampleCard({ slug, name, verdict, score }: { slug: string; name: string; verdict: Verdict; score: number }) {
  return (
    <Link href={`/sample/${slug}`} className={CARD}>
      <span className="flex items-start justify-between gap-4">
        <span className="text-lg leading-tight font-bold">{productTitle(name)}</span>
        <VerdictBadge verdict={verdict} score={score} />
      </span>
      <span className="flex items-center gap-2 text-sm font-semibold">
        Read the sample
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
