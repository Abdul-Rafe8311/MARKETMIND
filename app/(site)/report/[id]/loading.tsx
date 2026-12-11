import { PageHero, Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";

const TILES = [1, 2, 3, 4];

export default function ReportLoading() {
  return (
    <main>
      <span role="status" className="sr-only">
        Loading report
      </span>
      <PageHero title="Opening your report">
        <Skeleton className="mt-8 mb-8 h-72" />
      </PageHero>
      <Section>
        <Skeleton className="h-12 w-64" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TILES.map((tile) => (
            <Skeleton key={tile} className="h-40" />
          ))}
        </div>
      </Section>
    </main>
  );
}
