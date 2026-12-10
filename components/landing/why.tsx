import { Check, X } from "lucide-react";
import { Reveal } from "./reveal";
import { Section, SectionHeading } from "./section";

const ROWS = [
  { guess: "Order stock and hope it sells", know: "Avoid wasting money on bad products" },
  { guess: "Copy the first price you see", know: "Understand competitor prices" },
  { guess: "Meet complaints in your own reviews", know: "Find customer complaints before you order" },
  { guess: "Sell the same thing as everyone", know: "Discover openings rivals have missed" },
  { guess: "Stare at a blank ad", know: "Get marketing hooks you can use today" },
];

export function Why() {
  return (
    <Section>
      <SectionHeading title="A hunch is the most expensive research" />
      <Reveal>
        <table className="block w-full lg:table lg:border-separate lg:border-spacing-0">
          <thead className="sr-only lg:not-sr-only">
            <tr className="text-left">
              <th scope="col" className="w-[42%] pb-6 pl-2 text-xl font-semibold text-muted">
                Going on a hunch
              </th>
              <th scope="col" className="rounded-t-3xl bg-ticket px-10 pt-8 pb-6 text-xl font-semibold text-on-ticket">
                Going with MarketMind
              </th>
            </tr>
          </thead>
          <tbody className="block space-y-3 lg:table-row-group lg:[&>tr:last-child>td:last-child]:rounded-b-3xl">
            {ROWS.map(({ guess, know }) => (
              <tr key={know} className="block overflow-hidden rounded-2xl border border-line lg:table-row">
                <td className="block p-4 text-muted lg:table-cell lg:border-t lg:border-line lg:py-6 lg:pl-2 lg:text-xl">
                  <span className="flex items-center gap-3">
                    <X aria-hidden className="size-5 shrink-0" />
                    {guess}
                  </span>
                </td>
                <td className="block bg-ticket p-4 text-lg font-semibold text-on-ticket lg:table-cell lg:border-t lg:border-on-ticket/25 lg:px-10 lg:py-6 lg:text-2xl lg:tracking-tight">
                  <span className="flex items-center gap-4">
                    <Check aria-hidden className="size-6 shrink-0" strokeWidth={3} />
                    {know}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Reveal>
    </Section>
  );
}
