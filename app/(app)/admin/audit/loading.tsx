import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageShell className="max-w-[1280px]">
      <span role="status" className="sr-only">
        Loading the audit log
      </span>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-6 h-96 rounded-lg" />
    </PageShell>
  );
}
