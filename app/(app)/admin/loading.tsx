import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageShell className="max-w-[1280px]">
      <span role="status" className="sr-only">
        Loading the admin panel
      </span>
      <Skeleton className="h-10 w-40" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((tile) => (
          <Skeleton key={tile} className="h-28 rounded-lg" />
        ))}
      </div>
      <Skeleton className="mt-6 h-96 rounded-lg" />
    </PageShell>
  );
}
