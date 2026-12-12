import type { Metadata } from "next";
import Link from "next/link";
import { FirstReport } from "@/components/app/first-report";
import { CompareBars, type Metric } from "@/components/compare-bars";
import { PageShell } from "@/components/page-shell";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { loadLatestPerProduct, type TrendReport } from "@/lib/finished-reports";
import { describeBuzz, describeCompetition } from "@/lib/plain-language";
import { requireUserId } from "@/lib/profile";
import { CARD_LINK } from "@/components/ui/card";
import { cn, formatCompact, formatCount, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Market trends" };

const SHOWN = 10;

const METRICS: Metric[] = [
  { key: "views", label: "TikTok views", kind: "count" },
  { key: "reviews", label: "Customer reviews", kind: "count" },
  { key: "listings", label: "Competing listings", kind: "count" },
  { key: "price", label: "Typical price", kind: "price" },
];

export default async function TrendsPage() {
  const reports = await loadLatestPerProduct(await requireUserId(), SHOWN);
  if (reports.length === 0) {
    return (
      <PageShell>
        <FirstReport />
      </PageShell>
    );
  }
  return (
    <PageShell>
      <h1 className="type-h1">Market trends</h1>
      <p className="mt-3 mb-6 max-w-[60ch] text-muted">
        Your latest report on each product, side by side. Figures are from the day you ran each report. Prices are in US dollars, converted at approximate rates.
      </p>
      <CompareBars
        metrics={METRICS}
        items={reports.map(({ title, market, trend }) => ({
          name: title,
          values: {
            views: trend?.views ?? null,
            reviews: market.reviewVolume,
            listings: market.competitorCount,
            price: market.medianPrice,
          },
        }))}
      />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {reports.map((report) => (
          <li key={report.id}>
            <TrendCard report={report} />
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

function TrendCard({ report: { id, title, verdict, score, market, trend } }: { report: TrendReport }) {
  return (
    <Link href={`/report/${id}`} className={cn(CARD_LINK, "block h-full")}>
      <span className="flex items-start justify-between gap-4">
        <span className="text-lg leading-tight font-semibold break-words">{title}</span>
        <VerdictBadge verdict={verdict} score={score} />
      </span>
      <span className="mt-3 block text-sm text-muted">
        {trend ? `${formatCompact(trend.views)} TikTok views. ${describeBuzz(trend)}` : "No TikTok data for this one."}
      </span>
      <span className="mt-2 block text-sm text-muted">
        {formatCount(market.competitorCount)} listings, typically {formatPrice(market.medianPrice)}. {describeCompetition(market)}
      </span>
    </Link>
  );
}
