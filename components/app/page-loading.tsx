import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [1, 2, 3];

/** Stands in for a page that is mostly a list. */
export function PageLoading({ label }: { label: string }) {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        {label}
      </span>
      <Skeleton className="h-10 w-56 sm:h-12" />
      <div className="mt-8 space-y-4">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-28" />
        ))}
      </div>
    </PageShell>
  );
}
