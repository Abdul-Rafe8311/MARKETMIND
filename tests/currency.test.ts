import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/lib/countries";
import { convertAmount, currencyNote, formatMoney, MOCK_RATES, moneyIn } from "@/lib/currency";
import { inDisplayCurrency } from "@/lib/report-money";
import { estimateMargin } from "@/agents/strategist";
import { fullReportSchema } from "@/lib/schemas/report";
import ice from "@/samples/ice-roller.json";

describe("conversion", () => {
  it("goes through the dollar", () => {
    expect(convertAmount(10, "USD", "EUR", MOCK_RATES)).toBeCloseTo(9);
    expect(convertAmount(9, "EUR", "USD", MOCK_RATES)).toBeCloseTo(10);
    expect(convertAmount(8, "GBP", "EUR", MOCK_RATES)).toBeCloseTo(9);
  });

  it("leaves an amount alone in its own currency, even with no rates", () => {
    expect(convertAmount(12.5, "EUR", "EUR", null)).toBe(12.5);
  });

  it("gives null when a rate is missing", () => {
    expect(convertAmount(10, "USD", "EUR", null)).toBeNull();
    expect(convertAmount(10, "USD", "EUR", { ...MOCK_RATES, EUR: 0 })).toBeNull();
  });

  it("has a mock rate for every currency", () => {
    for (const code of CURRENCIES) expect(MOCK_RATES[code]).toBeGreaterThan(0);
  });
});

describe("formatting", () => {
  it("rounds to cents", () => {
    expect(formatMoney(convertAmount(19.99, "USD", "GBP", MOCK_RATES) ?? 0, "GBP")).toBe("£15.99");
    expect(formatMoney(1299, "USD")).toBe("$1,299.00");
  });

  it.each([
    [14.99, "¥2,249"],
    [0.003, "¥0"],
  ])("writes yen with no decimals: %s", (dollars, shown) => {
    expect(moneyIn("USD", "JPY", MOCK_RATES).format(dollars)).toBe(shown);
  });

  it("writes whole numbers for rupees and taka too", () => {
    expect(formatMoney(2500.4, "PKR")).not.toMatch(/\./);
    expect(formatMoney(999.5, "BDT")).not.toMatch(/\./);
  });

  it("can drop the cents for chart axes", () => {
    expect(formatMoney(12.99, "USD", { whole: true })).toBe("$13");
  });

  it("writes every supported currency without throwing", () => {
    for (const code of CURRENCIES) expect(formatMoney(1234.5, code)).toMatch(/\d/);
  });
});

describe("showing a report in another currency", () => {
  it("converts and says so", () => {
    const money = moneyIn("USD", "EUR", MOCK_RATES);
    expect(money).toMatchObject({ currency: "EUR", converted: true, rateMissing: false });
    expect(currencyNote("USD", "EUR", money)).toBe("Prices converted to EUR at approximate rates.");
  });

  it("says nothing when nothing changed", () => {
    expect(currencyNote("USD", "USD", moneyIn("USD", "USD", MOCK_RATES))).toBeNull();
  });

  it("falls back to the original currency, and says so, when no rate could be loaded", () => {
    const money = moneyIn("USD", "EUR", null);
    expect(money).toMatchObject({ currency: "USD", converted: false, rateMissing: true });
    expect(money.format(10)).toBe("$10.00");
    expect(currencyNote("USD", "EUR", money)).toBe("Showing prices in USD (exchange rate unavailable)");
  });
});

describe("the margin", () => {
  it("is worked out in the report's own currency, and the percent survives display conversion", () => {
    // Everything here is in euros, as it would be found in France.
    const margin = estimateMargin(20, [4, 5, 6, 8]);
    expect(margin).toEqual({ supplierCost: 6, profit: 14, percent: 70 });

    const sample = fullReportSchema.parse(ice);
    const report = { ...sample, result: { ...sample.result, country: "FR" as const, currency: "EUR" as const }, margin };
    const { report: shown, note } = inDisplayCurrency(report, MOCK_RATES);
    expect(shown.margin?.percent).toBe(70);
    expect(shown.margin?.profit).toBe(14);
    expect(shown.result.currency).toBe("EUR");
    expect(note).toBeNull();
  });

  it("converts for display only, keeping the percent, when the report is in dollars", () => {
    const sample = fullReportSchema.parse(ice);
    const report = { ...sample, result: { ...sample.result, country: "GB" as const }, margin: { supplierCost: 5, profit: 15, percent: 75 } };
    const { report: shown, note } = inDisplayCurrency(report, MOCK_RATES);
    expect(shown.result.currency).toBe("GBP");
    expect(shown.margin).toEqual({ supplierCost: 4, profit: 12, percent: 75 });
    expect(shown.insights.strategy.suggestedPrice).toBeCloseTo(sample.insights.strategy.suggestedPrice * 0.8);
    expect(note).toBe("Prices converted to GBP at approximate rates.");
    // The saved report is untouched.
    expect(report.result.currency).toBe("USD");
    expect(report.margin?.profit).toBe(15);
  });
});
