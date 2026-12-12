import { z } from "zod";

/** Every currency a country can be priced in, and so every currency the report page can show. */
export const CURRENCIES = ["USD", "GBP", "CAD", "AUD", "EUR", "AED", "SAR", "PKR", "INR", "BDT", "TRY", "BRL", "MXN", "JPY", "SGD"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export type Country = {
  code: string;
  name: string;
  /** What the closed picker shows beside the flag, so it never overflows. */
  short: string;
  flag: string;
  currency: CurrencyCode;
  /** Google's `gl` and `hl` for Serper. */
  gl: string;
  hl: string;
  /** The Amazon store the Apify actor can search for this country, or null where there is none. */
  amazonDomain: string | null;
};

const country = (
  code: string,
  name: string,
  short: string,
  flag: string,
  currency: CurrencyCode,
  gl: string,
  hl: string,
  amazonDomain: string | null,
): Country => ({ code, name, short, flag, currency, gl, hl, amazonDomain });

/** Worldwide first, then the rest in the order the picker lists them. One list for the browser and the server. */
export const COUNTRIES = [
  country("WW", "Worldwide", "Worldwide", "🌍", "USD", "us", "en", "amazon.com"),
  country("US", "United States", "US", "🇺🇸", "USD", "us", "en", "amazon.com"),
  country("GB", "United Kingdom", "UK", "🇬🇧", "GBP", "gb", "en", "amazon.co.uk"),
  country("CA", "Canada", "Canada", "🇨🇦", "CAD", "ca", "en", "amazon.ca"),
  country("AU", "Australia", "Australia", "🇦🇺", "AUD", "au", "en", "amazon.com.au"),
  country("FR", "France", "France", "🇫🇷", "EUR", "fr", "fr", "amazon.fr"),
  country("DE", "Germany", "Germany", "🇩🇪", "EUR", "de", "de", "amazon.de"),
  country("ES", "Spain", "Spain", "🇪🇸", "EUR", "es", "es", "amazon.es"),
  country("IT", "Italy", "Italy", "🇮🇹", "EUR", "it", "it", "amazon.it"),
  country("NL", "Netherlands", "Netherlands", "🇳🇱", "EUR", "nl", "nl", "amazon.nl"),
  country("AE", "United Arab Emirates", "UAE", "🇦🇪", "AED", "ae", "en", "amazon.ae"),
  country("SA", "Saudi Arabia", "Saudi", "🇸🇦", "SAR", "sa", "en", "amazon.sa"),
  country("PK", "Pakistan", "Pakistan", "🇵🇰", "PKR", "pk", "en", null),
  country("IN", "India", "India", "🇮🇳", "INR", "in", "en", "amazon.in"),
  country("BD", "Bangladesh", "Bangladesh", "🇧🇩", "BDT", "bd", "en", null),
  country("TR", "Turkey", "Turkey", "🇹🇷", "TRY", "tr", "tr", "amazon.com.tr"),
  country("BR", "Brazil", "Brazil", "🇧🇷", "BRL", "br", "pt", "amazon.com.br"),
  country("MX", "Mexico", "Mexico", "🇲🇽", "MXN", "mx", "es", "amazon.com.mx"),
  country("JP", "Japan", "Japan", "🇯🇵", "JPY", "jp", "ja", "amazon.co.jp"),
  country("SG", "Singapore", "Singapore", "🇸🇬", "SGD", "sg", "en", "amazon.sg"),
] as const satisfies readonly Country[];

export type CountryCode = (typeof COUNTRIES)[number]["code"];

export const WORLDWIDE: CountryCode = "WW";

const CODES = COUNTRIES.map(({ code }) => code) as [CountryCode, ...CountryCode[]];

/** The allowlist. Anything else, or nothing, means worldwide. */
export const countryCodeSchema = z.enum(CODES).catch(WORLDWIDE);

export function parseCountry(value: unknown): CountryCode {
  return countryCodeSchema.parse(value);
}

export function countryOf(code: CountryCode): Country {
  return COUNTRIES.find((item) => item.code === code) ?? COUNTRIES[0];
}

export const currencyCodeSchema = z.enum(CURRENCIES).catch("USD");

/** The currency a country's shoppers expect to see. */
export const currencyOf = (code: CountryCode): CurrencyCode => countryOf(code).currency;

/** The countries whose Amazon store the actor can search. */
export const hasAmazonStore = (code: CountryCode): boolean => countryOf(code).amazonDomain !== null;

/** "Researched for: France". */
export const countryLabel = (code: CountryCode): string => countryOf(code).name;

/**
 * The market the providers are asked about. A country with no Amazon store is researched worldwide,
 * so one report never mixes prices from two currencies.
 */
export function searchMarketOf(code: CountryCode): Country {
  const wanted = countryOf(code);
  return wanted.amazonDomain ? wanted : countryOf(WORLDWIDE);
}

/** The note for a report whose country fell back to worldwide results, or null. */
export function amazonFallbackNote(code: CountryCode): string | null {
  return hasAmazonStore(code) ? null : `Amazon data not available for ${countryLabel(code)}, showing global results.`;
}
