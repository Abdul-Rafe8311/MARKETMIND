import type { Market } from "@/lib/schemas/report";
import { formatCount, formatPrice } from "@/lib/utils";
import { Thumbnail } from "./thumbnail";

type ProductHeaderProps = { title: string; date: string; market: Market; image: string | null | undefined };

/** What the report is about. */
export function ProductHeader({ title, date, market, image }: ProductHeaderProps) {
  const facts = [
    `Researched ${date}`,
    `Typically ${formatPrice(market.medianPrice)}`,
    `${formatCount(market.competitorCount)} listings found`,
  ];
  return (
    <header className="mb-5 flex items-center gap-4">
      {image && <Thumbnail src={image} />}
      <div className="min-w-0">
        <h1 className="label-type text-3xl break-words text-balance sm:text-4xl">{title}: should you sell it?</h1>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-muted">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
    </header>
  );
}
