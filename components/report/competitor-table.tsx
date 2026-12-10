import type { Competitor } from "@/lib/schemas/report";
import { formatCount, formatPrice } from "@/lib/utils";
import { Section } from "./section";

export function CompetitorTable({ competitors }: { competitors: Competitor[] }) {
  return (
    <Section id="rivals" title="Who you're up against" intro="The competitors with the most reviews.">
      <table className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b-2 border-ink">
            <th className="py-2 font-semibold">Product</th>
            <th className="w-22 py-2 text-right font-semibold sm:w-32">Price</th>
            <th className="w-24 py-2 text-right font-semibold sm:w-40">Reviews</th>
          </tr>
        </thead>
        <tbody>
          {competitors.map((item, index) => (
            <tr key={`${item.link}-${index}`} className="border-b border-line align-top transition-colors hover:bg-shelf">
              <td className="py-3 pr-3">
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="line-clamp-2 font-semibold break-words underline decoration-line underline-offset-4 hover:decoration-ink"
                >
                  {item.name}
                </a>
                <span className="block text-sm break-words text-muted">{item.store}</span>
                {item.bestSellerRank && (
                  <span className="block text-sm break-words text-muted">
                    Best seller no. {formatCount(item.bestSellerRank.rank)} in {item.bestSellerRank.category}
                  </span>
                )}
              </td>
              <td className="py-3 text-right font-semibold tabular-nums">{formatPrice(item.price)}</td>
              <td className="py-3 text-right tabular-nums">
                {item.reviewCount === null ? <span className="text-muted">None listed</span> : formatCount(item.reviewCount)}
                {item.rating !== null && <span className="block text-sm text-muted">{item.rating.toFixed(1)} stars</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
