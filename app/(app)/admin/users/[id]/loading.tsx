import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageShell className="max-w-[1280px]">
      <span role="status" className="sr-only">
        Loading this user
      </span>
      <Skeleton className="h-10 w-72" />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {[1, 2, 3, 4].map((card) => (
          <Skeleton key={card} className="h-56 rounded-lg" />
        ))}
      </div>
    </PageShell>
  );
}
