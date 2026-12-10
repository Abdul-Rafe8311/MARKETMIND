import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportLoading() {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        Loading report
      </span>
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="mt-5 h-56" />
      <Skeleton className="mt-14 h-72" />
    </PageShell>
  );
}
