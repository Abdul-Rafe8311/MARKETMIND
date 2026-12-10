import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = [1, 2, 3, 4];

export default function DashboardLoading() {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        Loading your overview
      </span>
      <Skeleton className="h-10 w-48 sm:h-12" />
      <Skeleton className="mt-6 h-56 rounded-2xl" />
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1.7fr]">
        <Skeleton className="h-52 rounded-xl" />
        <Skeleton className="h-52 rounded-xl" />
        <Skeleton className="h-52 rounded-xl sm:col-span-2 lg:col-span-1" />
      </div>
      <Skeleton className="mt-12 h-8 w-48" />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {CARDS.map((card) => (
          <Skeleton key={card} className="h-36 rounded-xl" />
        ))}
      </div>
    </PageShell>
  );
}
