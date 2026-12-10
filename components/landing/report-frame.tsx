import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { VerdictTicket } from "@/components/report/verdict-ticket";
import type { Sample } from "@/lib/samples";
import { formatCount, formatPrice } from "@/lib/utils";
import { TagShelf } from "./tag-shelf";

/** A real sample report, shown as it looks in a browser. */
export function ReportFrame({ sample }: { sample: Sample }) {
  const { slug, name, report } = sample;
  const { market, competitors, reason } = report.result;
  const { suggestedPrice } = report.insights.strategy;
  const facts = [
    ["Competing listings", formatCount(market.competitorCount)],
    ["Typical price", formatPrice(market.medianPrice)],
    ["Reviews on rivals", formatCount(market.reviewVolume)],
  ];

  return (
    <div className="overflow-hidden rounded-2xl border-4 border-panel bg-paper shadow-[0_40px_80px_-24px] shadow-panel/40">
      <div className="flex items-center gap-4 bg-panel px-3 pb-1 text-on-panel sm:px-4">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-3 rounded-full bg-on-panel/25" />
          <span className="size-3 rounded-full bg-on-panel/25" />
          <span className="size-3 rounded-full bg-ticket" />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm">{name}: a real report</p>
        <Link
          href={`/sample/${slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ticket underline-offset-4 hover:underline focus-visible:outline-ticket"
        >
          Open it
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      <div className="p-3 sm:p-6">
        <VerdictTicket verdict={report.verdict} score={report.score} reason={reason} />
        <dl className="mt-6 grid grid-cols-3 gap-3 px-1">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="label-type text-2xl sm:text-5xl">{value}</dd>
            </div>
          ))}
        </dl>
        <TagShelf
          className="mt-8"
          prices={competitors.map(({ price }) => price)}
          markers={[
            { label: "Sell yours at", price: suggestedPrice, className: "text-go" },
            { label: "Typical", price: market.medianPrice, className: "text-ink" },
          ]}
        />
      </div>
    </div>
  );
}
