import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        Loading your reports
      </span>
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="mt-5 h-12" />
      <div className="mt-16 space-y-3">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    </PageShell>
  );
}
