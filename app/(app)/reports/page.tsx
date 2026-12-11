import type { Metadata } from "next";
import { FirstReport } from "@/components/app/first-report";
import { ReportHistory } from "@/components/app/report-history";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/profile";
import { loadReportSummaries } from "@/lib/report-summary";

export const metadata: Metadata = { title: "Research history" };

export default async function ReportsPage() {
  const reports = await loadReportSummaries((await requireProfile()).id);
  if (reports.length === 0) {
    return (
      <PageShell>
        <h1 className="type-h1 mb-6 ">Research history</h1>
        <Card className="sm:p-8">
          <FirstReport />
        </Card>
      </PageShell>
    );
  }
  return (
    <PageShell>
      <h1 className="type-h1 mb-6 ">Research history</h1>
      <ReportHistory reports={reports} />
    </PageShell>
  );
}
