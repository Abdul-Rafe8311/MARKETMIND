import { CURRENCIES, type CurrencyCode } from "./countries";

/** Units of each currency that one US dollar buys. */
export type Rates = Record<CurrencyCode, number>;

/** Fixed numbers for mock mode and tests, so nothing needs the network. */
export const MOCK_RATES: Rates = {
  USD: 1,
  GBP: 0.8,
  CAD: 1.4,
  AUD: 1.5,
  EUR: 0.9,
  AED: 3.67,
  SAR: 3.75,
  PKR: 280,
  INR: 83,
  BDT: 110,
  TRY: 32,
  BRL: 5,
  MXN: 17,
  JPY: 150,
  SGD: 1.35,
};

/** Whole-number currencies: a fraction of one is too small to matter. */
const WHOLE_NUMBER: readonly CurrencyCode[] = ["JPY", "PKR", "BDT"];

/**
 * How each currency is written. The local number style, except for the other dollar currencies, which
 * would all print as a bare "$" in their own locale: they use English so that "CA$" and "A$" tell them apart.
 */
const LOCALES: Record<CurrencyCode, string> = {
  USD: "en-US",
  GBP: "en-GB",
  CAD: "en-US",
  AUD: "en-US",
  EUR: "de-DE",
  AED: "en-AE",
  SAR: "en-SA",
  PKR: "en-PK",
  INR: "en-IN",
  BDT: "en-BD",
  TRY: "tr-TR",
  BRL: "pt-BR",
  MXN: "en-US",
  JPY: "en-US",
  SGD: "en-US",
};

const formatters = new Map<string, Intl.NumberFormat>();

/** "$12.99", "£9.99", "¥1,980". With `whole`, no cents, for chart axes. */
export function formatMoney(amount: number, currency: CurrencyCode, { whole = false } = {}): string {
  const key = `${currency}:${whole}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    const digits = whole || WHOLE_NUMBER.includes(currency) ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {};
    formatter = new Intl.NumberFormat(LOCALES[currency], { style: "currency", currency, ...digits });
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}

/** Converts through the dollar. Null when a rate is missing, so the caller keeps the original. */
export function convertAmount(amount: number, from: CurrencyCode, to: CurrencyCode, rates: Rates | null): number | null {
  if (from === to) return amount;
  const fromRate = rates?.[from];
  const toRate = rates?.[to];
  if (!fromRate || !toRate) return null;
  return (amount / fromRate) * toRate;
}

export type Money = {
  /** The currency the numbers are shown in: the one asked for, or the original if no rate was available. */
  currency: CurrencyCode;
  /** True when the numbers were changed from their original currency. */
  converted: boolean;
  /** True when a conversion was asked for and couldn't be made. */
  rateMissing: boolean;
  /** An amount in the original currency, as a number in the shown one. */
  convert: (amount: number) => number;
  format: (amount: number) => string;
  /** The same without cents, for chart axes. */
  formatWhole: (amount: number) => string;
};

/** Shows amounts stored in `original` as `wanted`. Without a rate they stay as they were. */
export function moneyIn(original: CurrencyCode, wanted: CurrencyCode, rates: Rates | null): Money {
  const works = convertAmount(1, original, wanted, rates) !== null;
  const currency = works ? wanted : original;
  const shown = (amount: number) => convertAmount(amount, original, currency, rates) ?? amount;
  return {
    convert: shown,
    currency,
    converted: works && original !== wanted,
    rateMissing: !works,
    format: (amount) => formatMoney(shown(amount), currency),
    formatWhole: (amount) => formatMoney(shown(amount), currency, { whole: true }),
  };
}

/** The note under the prices. Null when nothing was converted and nothing failed. */
export function currencyNote(original: CurrencyCode, wanted: CurrencyCode, money: Money): string | null {
  if (money.rateMissing) return `Showing prices in ${original} (exchange rate unavailable)`;
  if (money.converted) return `Prices converted to ${wanted} at approximate rates.`;
  return null;
}

export const isCurrency = (value: unknown): value is CurrencyCode => CURRENCIES.some((code) => code === value);
