import Link from "next/link";
import { Button } from "@/components/ui/button";

export function FailedTask({ title, query }: { title: string; query: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-nogo/50 bg-card p-4 sm:p-5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold break-words">{title} didn&apos;t finish</p>
        <p className="mt-1 text-sm text-muted">It won&apos;t count towards your limit. A shorter, more general name usually works.</p>
      </div>
      <Button asChild variant="outline">
        <Link href={`/new?q=${encodeURIComponent(query)}`}>Try again</Link>
      </Button>
    </div>
  );
}
