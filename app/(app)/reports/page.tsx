import type { Metadata } from "next";
import { FirstReport } from "@/components/app/first-report";
import { ReportHistory } from "@/components/app/report-history";
import { PageShell } from "@/components/page-shell";
import { requireProfile } from "@/lib/profile";
import { loadReportSummaries } from "@/lib/report-summary";

export const metadata: Metadata = { title: "Research history" };

export default async function ReportsPage() {
  const reports = await loadReportSummaries((await requireProfile()).id);
  if (reports.length === 0) {
    return (
      <PageShell>
        <FirstReport />
      </PageShell>
    );
  }
  return (
    <PageShell>
      <h1 className="label-type mb-6 text-4xl sm:text-5xl">Research history</h1>
      <ReportHistory reports={reports} />
    </PageShell>
  );
}
