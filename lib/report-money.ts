import { currencyOf, type CountryCode, type CurrencyCode } from "./countries";
import { currencyNote, moneyIn, type Money, type Rates } from "./currency";
import type { FullReport } from "./schemas/report";

/** What a report needs to be shown in its country's currency. */
type Priced = { country: CountryCode; currency: CurrencyCode };

/** How to write a report's prices where there is no currency switch: in the researched country's currency. */
export const reportMoney = ({ country, currency }: Priced, rates: Rates | null): Money => moneyIn(currency, currencyOf(country), rates);

/**
 * A report ready to print: every price converted to the researched country's currency, and the line to put
 * under them. Percentages don't change. The saved report is never touched.
 */
export function inDisplayCurrency(report: FullReport, rates: Rates | null): { report: FullReport; note: string | null } {
  const { result, insights, margin } = report;
  const money = reportMoney(result, rates);
  const { convert } = money;
  const shown: FullReport = {
    ...report,
    result: {
      ...result,
      currency: money.currency,
      market: {
        ...result.market,
        minPrice: convert(result.market.minPrice),
        medianPrice: convert(result.market.medianPrice),
        maxPrice: convert(result.market.maxPrice),
      },
      competitors: result.competitors.map((rival) => ({ ...rival, price: convert(rival.price) })),
    },
    insights: { ...insights, strategy: { ...insights.strategy, suggestedPrice: convert(insights.strategy.suggestedPrice) } },
    margin: margin && { ...margin, supplierCost: convert(margin.supplierCost), profit: convert(margin.profit) },
  };
  return { report: shown, note: currencyNote(result.currency, currencyOf(result.country), money) };
}
