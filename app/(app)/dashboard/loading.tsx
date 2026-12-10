import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = [1, 2, 3, 4];

export default function DashboardLoading() {
  return (
    <PageShell>
      <span role="status" className="sr-only">
        Loading your reports
      </span>
      <Skeleton className="h-10 w-3/4 max-w-md sm:h-12" />
      <Skeleton className="mt-5 h-12" />
      <div className="mt-14 grid gap-10 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <Skeleton className="h-8 w-48" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {CARDS.map((card) => (
              <Skeleton key={card} className="ticket-shape h-40" />
            ))}
          </div>
        </div>
        <Skeleton className="order-first h-64 md:order-none" />
      </div>
    </PageShell>
  );
}
