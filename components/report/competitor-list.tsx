import { ExternalLink } from "lucide-react";
import type { Competitor } from "@/lib/schemas/report";
import { formatPrice, pluralise } from "@/lib/utils";
import { SaveButton, type Saving } from "./save-button";
import { Thumbnail } from "./thumbnail";

export type CompetitorItem = { competitor: Competitor; saving?: Saving };

export function CompetitorList({ items }: { items: CompetitorItem[] }) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {items.map(({ competitor, saving }, index) => (
        <li key={`${competitor.link}-${index}`} className="flex gap-4 rounded-xl border border-edge bg-card p-4 transition duration-200 hover:-translate-y-1 hover:border-ticket">
          <Thumbnail src={competitor.image} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <p className="line-clamp-2 leading-snug font-semibold break-words">{competitor.name}</p>
              <p className="label-type shrink-0 text-2xl">{formatPrice(competitor.price)}</p>
            </div>
            <p className="mt-1 text-sm break-words text-muted">{describe(competitor)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5">
              <a
                href={competitor.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={`View listing for ${competitor.name}, opens in a new tab`}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
              >
                View listing
                <ExternalLink aria-hidden className="size-4" />
              </a>
              {saving && <SaveButton link={competitor.link} name={competitor.name} saving={saving} />}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function describe({ store, rating, reviewCount, bestSellerRank }: Competitor): string {
  return [
    store,
    rating !== null && `${rating.toFixed(1)} stars`,
    reviewCount === null ? "no reviews listed" : pluralise(reviewCount, "review"),
    bestSellerRank && `best seller no. ${bestSellerRank.rank} in ${bestSellerRank.category}`,
  ]
    .filter(Boolean)
    .join(", ");
}
