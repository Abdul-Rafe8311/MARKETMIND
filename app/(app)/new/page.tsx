import type { Metadata } from "next";
import { StartResearch } from "@/components/app/start-research";
import { PageShell } from "@/components/page-shell";
import { ReportsMeter } from "@/components/reports-meter";
import { reportsLeft } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";

export const metadata: Metadata = { title: "New product research" };

type NewReportProps = { searchParams: Promise<{ q?: string }> };

export default async function NewReportPage({ searchParams }: NewReportProps) {
  const [{ q = "" }, profile] = await Promise.all([searchParams, requireProfile()]);
  return (
    <PageShell>
      <h1 className="label-type text-4xl text-balance sm:text-6xl">Should you sell it?</h1>
      <p className="mt-3 max-w-[55ch] text-muted">Name a product or paste its link. The verdict takes about a minute.</p>
      <div className="mt-6">
        <StartResearch key={q} profile={profile} query={q} />
      </div>
      <div className="mt-10 max-w-sm">
        <ReportsMeter plan={profile.plan} left={reportsLeft(profile)} />
      </div>
    </PageShell>
  );
}
