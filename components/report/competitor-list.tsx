import { ExternalLink } from "lucide-react";
import type { Competitor } from "@/lib/schemas/report";
import { Card } from "@/components/ui/card";
import { pluralise } from "@/lib/utils";
import { Price } from "./currency-context";
import { SaveButton, type Saving } from "./save-button";
import { Thumbnail } from "./thumbnail";

/** `price` is for lists that mix reports, where each price is written for its own report. Otherwise the page's currency choice applies. */
export type CompetitorItem = { competitor: Competitor; saving?: Saving; price?: string };

export function CompetitorList({ items }: { items: CompetitorItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {items.map(({ competitor, saving, price }, index) => (
        <Card as="li" key={`${competitor.link}-${index}`} className="flex gap-4">
          <Thumbnail src={competitor.image} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <p className="line-clamp-2 leading-snug font-semibold break-words">{competitor.name}</p>
              <p className="type-display shrink-0 text-2xl">{price ?? <Price value={competitor.price} />}</p>
            </div>
            <p className="mt-1 text-sm break-words text-muted">{describe(competitor)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5">
              <a
                href={competitor.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={`View listing for ${competitor.name}, opens in a new tab`}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-4"
              >
                View listing
                <ExternalLink aria-hidden className="size-4" />
              </a>
              {saving && <SaveButton link={competitor.link} name={competitor.name} saving={saving} />}
            </div>
          </div>
        </Card>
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
