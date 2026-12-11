"use client";

import { useState } from "react";
import { ReportCard } from "@/components/report-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { filterReports, type ReportFilter, type ReportSort } from "@/lib/report-filter";
import type { ReportSummary } from "@/lib/report-summary";
import { cn, pluralise } from "@/lib/utils";

const NO_FILTER: ReportFilter = { search: "", verdict: "all", sort: "newest" };

const VERDICTS: { value: ReportFilter["verdict"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "GO", label: "GO" },
  { value: "RISKY", label: "RISKY" },
  { value: "NO-GO", label: "NO-GO" },
];

const SORTS: { value: ReportSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest", label: "Highest score" },
  { value: "lowest", label: "Lowest score" },
];

/** Every finished report, with search, a verdict filter and sorting. */
export function ReportHistory({ reports }: { reports: ReportSummary[] }) {
  const [filter, setFilter] = useState(NO_FILTER);
  const shown = filterReports(reports, filter);
  const change = (part: Partial<ReportFilter>) => setFilter({ ...filter, ...part });

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          type="search"
          aria-label="Search your reports"
          placeholder="Search your reports"
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <select
          aria-label="Sort"
          value={filter.sort}
          onChange={(event) => change({ sort: event.target.value as ReportSort })}
          className="min-h-12 rounded-full border border-ink/30 bg-card px-5 text-base"
        >
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3">
        <Tabs label="Verdict" options={VERDICTS} selected={filter.verdict} onSelect={(verdict) => change({ verdict })} />
      </div>
      <p role="status" className="mt-5 text-sm text-muted">
        {pluralise(shown.length, "report")}
      </p>
      {shown.length > 0 ? (
        <ReportGrid reports={shown} />
      ) : (
        <Card className="mt-3">
          <p className="mb-4">No reports match. Try another word or verdict.</p>
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            Show all reports
          </Button>
        </Card>
      )}
    </>
  );
}

export function ReportGrid({ reports, className }: { reports: ReportSummary[]; className?: string }) {
  return (
    <ul className={cn("mt-3 grid gap-4 sm:grid-cols-2", className)}>
      {reports.map((report) => (
        <li key={report.id}>
          <ReportCard report={report} />
        </li>
      ))}
    </ul>
  );
}
