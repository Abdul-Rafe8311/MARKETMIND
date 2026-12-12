// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CurrencyProvider } from "@/components/report/currency-context";
import { CurrencySwitch } from "@/components/report/currency-switch";
import { MarketStats } from "@/components/report/market-stats";
import { ReportHero } from "@/components/report/report-hero";
import type { CountryCode, CurrencyCode } from "@/lib/countries";
import { MOCK_RATES, type Rates } from "@/lib/currency";

const market = { competitorCount: 12, minPrice: 10, medianPrice: 20, maxPrice: 100, reviewVolume: 500 };

function page({ country, original, initial, rates = MOCK_RATES }: { country: CountryCode; original: CurrencyCode; initial: CurrencyCode; rates?: Rates | null }): ReactNode {
  return (
    <CurrencyProvider original={original} initial={initial} rates={rates} reportId="r1">
      <ReportHero title="Ice roller" date="1 Dec" market={market} country={country} verdict="GO" score={80} reason="Steady demand." actions={<CurrencySwitch />} />
      <MarketStats market={market} trend={null} />
    </CurrencyProvider>
  );
}

/** The hero line, with the non-breaking spaces some currencies use turned into plain ones. */
const typically = () => (screen.getByText(/Typically/).textContent ?? "").replace(/\s/g, " ");

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("a report researched for another country", () => {
  it("shows the country badge, and prices in that country's currency with the note", () => {
    render(page({ country: "FR", original: "USD", initial: "EUR" }));
    expect(screen.getByText(/Researched for: France/)).toBeTruthy();
    expect(typically()).toContain("18,00 €");
    expect(screen.getByText("Prices converted to EUR at approximate rates.")).toBeTruthy();
  });

  it("shows no conversion note when the report is already in that currency", () => {
    render(page({ country: "WW", original: "USD", initial: "USD" }));
    expect(screen.getByText(/Researched for: Worldwide/)).toBeTruthy();
    expect(screen.queryByText(/converted/)).toBeNull();
    expect(screen.queryByText(/Amazon data not available/)).toBeNull();
  });

  it.each([
    ["PK", "Pakistan"],
    ["BD", "Bangladesh"],
  ] as const)("says Amazon has no data for %s, and shows the dollar results converted", (country, name) => {
    render(page({ country, original: "USD", initial: country === "PK" ? "PKR" : "BDT" }));
    expect(screen.getByText(`Amazon data not available for ${name}, showing global results.`)).toBeTruthy();
  });

  it("shows the original currency, with a note, when rates can't be loaded", () => {
    render(page({ country: "FR", original: "USD", initial: "EUR", rates: null }));
    expect(typically()).toContain("$20.00");
    expect(screen.getByText("Showing prices in USD (exchange rate unavailable)")).toBeTruthy();
  });

  it("lets the person change the display currency, and remembers it for this report", async () => {
    render(page({ country: "FR", original: "USD", initial: "EUR" }));
    await userEvent.click(screen.getByRole("button", { name: "Show prices in" }));
    await userEvent.click(screen.getByRole("option", { name: /JPY/ }));
    expect(typically()).toContain("¥3,000");
    expect(screen.getByText("Prices converted to JPY at approximate rates.")).toBeTruthy();
    expect(localStorage.getItem("marketmind:currency:r1")).toBe("JPY");
  });

  it("starts from the saved choice for this report", async () => {
    localStorage.setItem("marketmind:currency:r1", "GBP");
    render(page({ country: "FR", original: "USD", initial: "EUR" }));
    expect(await screen.findByText("Prices converted to GBP at approximate rates.")).toBeTruthy();
  });
});
