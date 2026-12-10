import type { Insights, Margin, Theme } from "@/lib/schemas/report";
import { formatPrice } from "@/lib/utils";
import { Section } from "./section";

export function InsightsSections({ insights, margin }: { insights: Insights; margin: Margin | null }) {
  const { complaints, praises, strategy } = insights;
  return (
    <>
      <Section id="customers" title="What customers say">
        <div className="grid gap-10 sm:grid-cols-2">
          <ThemeList title="What they complain about" themes={complaints} />
          <ThemeList title="What they like" themes={praises} />
        </div>
      </Section>
      <Section id="strategy" title="How to win">
        <div className="grid gap-8 sm:grid-cols-[auto_1fr]">
          <div className="ticket-shape self-start bg-ticket text-on-ticket p-5 pr-10 sm:max-w-64">
            <p>Sell it for</p>
            <p className="label-type mt-1 text-5xl">{formatPrice(strategy.suggestedPrice)}</p>
            <p className="mt-3 text-sm">{strategy.priceRationale}</p>
            {margin && <MarginEstimate margin={margin} />}
          </div>
          <div>
            <h3 className="text-xl font-bold">Your angle</h3>
            <p className="mt-2 max-w-[65ch]">{strategy.angle}</p>
            <h3 className="mt-6 text-xl font-bold">Hooks for your ads</h3>
            <ul className="mt-2 space-y-2">
              {strategy.hooks.map((hook) => (
                <li key={hook} className="border-l-4 border-ticket pl-3 text-lg">
                  {hook}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </>
  );
}

function MarginEstimate({ margin }: { margin: Margin }) {
  return (
    <dl className="mt-4 border-t-2 border-ink pt-3">
      <dt className="text-sm">Typical AliExpress cost</dt>
      <dd className="font-bold">{formatPrice(margin.supplierCost)}</dd>
      <dt className="mt-2 text-sm">Estimated profit per sale</dt>
      <dd className="label-type text-3xl">
        {formatPrice(margin.profit)} ({margin.percent}%)
      </dd>
      <dd className="mt-1 text-sm">Before shipping, ads and fees.</dd>
    </dl>
  );
}

function ThemeList({ title, themes }: { title: string; themes: Theme[] }) {
  return (
    <div>
      <h3 className="text-xl font-bold">{title}</h3>
      {themes.length === 0 && <p className="mt-2 text-muted">Not enough public reviews to summarise.</p>}
      <ul className="mt-3 space-y-5">
        {themes.map((item) => (
          <li key={item.theme}>
            <p className="font-semibold first-letter:uppercase">{item.theme}</p>
            <p>{item.detail}</p>
            {item.quote && (
              <blockquote className="mt-1 text-muted">
                “{item.quote}”{" "}
                {item.sourceUrl && (
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                    Source
                  </a>
                )}
              </blockquote>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
