import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { ScoreRing } from "@/components/report/score-ring";
import { VERDICT_TEXT, VerdictBadge } from "@/components/report/verdict-badge";
import type { ReportSummary } from "@/lib/report-summary";
import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const CARD =
  "group flex h-full min-h-36 flex-col justify-between gap-4 rounded-xl border border-edge bg-card p-5 transition duration-200 hover:-translate-y-1 hover:border-ticket";

export function ReportCard({ report }: { report: ReportSummary }) {
  return (
    <Link href={`/report/${report.id}`} className={CARD}>
      <span className="flex items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="line-clamp-2 text-lg leading-tight font-bold break-words">{report.title}</span>
          <span className="mt-1 block text-sm text-muted">{report.date}</span>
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

function CardFooter({ report: { status, detail } }: { report: ReportSummary }) {
  if (status === "running") {
    return (
      <span className="flex items-center gap-2 font-semibold">
        <Loader2 aria-hidden className="size-5 animate-spin" />
        {detail}
      </span>
    );
  }
  return <span className={cn("text-sm", status === "failed" && "text-muted")}>{detail}</span>;
}

/** A public sample, for people with no reports of their own yet. */
export function SampleCard({ slug, name, verdict, score }: { slug: string; name: string; verdict: Verdict; score: number }) {
  return (
    <Link href={`/sample/${slug}`} className={CARD}>
      <span className="flex items-start justify-between gap-4">
        <span className="text-lg leading-tight font-bold">{name}</span>
        <VerdictBadge verdict={verdict} score={score} />
      </span>
      <span className="flex items-center gap-2 text-sm font-semibold">
        Read the sample
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
