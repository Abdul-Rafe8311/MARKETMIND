import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

const FIGURES = [1, 2, 3, 4];

export default function ReportLoading() {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        Loading report
      </span>
      <Skeleton className="h-9 w-2/3 max-w-lg" />
      <Skeleton className="mt-5 h-12" />
      <Skeleton className="ticket-shape mt-5 h-72 sm:h-88" />
      <div className="mt-14 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {FIGURES.map((figure) => (
          <div key={figure} className="space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-8" />
            <Skeleton className="h-5 w-5/6" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-56" />
    </PageShell>
  );
}
