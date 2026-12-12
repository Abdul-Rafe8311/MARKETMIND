import { describe, expect, it } from "vitest";
import { amazonFallbackNote, COUNTRIES, countryOf, currencyOf, parseCountry, searchMarketOf } from "@/lib/countries";

describe("the country allowlist", () => {
  it.each(COUNTRIES.map(({ code }) => code))("accepts %s", (code) => expect(parseCountry(code)).toBe(code));

  it.each([undefined, null, "", "xx", "ww", "FRANCE", 42, {}, "US; drop table"])("turns %j into worldwide", (value) =>
    expect(parseCountry(value)).toBe("WW"),
  );

  it("has the twenty countries asked for, worldwide first", () => {
    expect(COUNTRIES).toHaveLength(20);
    expect(COUNTRIES[0].code).toBe("WW");
  });
});

describe("country to currency", () => {
  it.each([
    ["WW", "USD"],
    ["US", "USD"],
    ["GB", "GBP"],
    ["CA", "CAD"],
    ["AU", "AUD"],
    ["FR", "EUR"],
    ["DE", "EUR"],
    ["ES", "EUR"],
    ["IT", "EUR"],
    ["NL", "EUR"],
    ["AE", "AED"],
    ["SA", "SAR"],
    ["PK", "PKR"],
    ["IN", "INR"],
    ["BD", "BDT"],
    ["TR", "TRY"],
    ["BR", "BRL"],
    ["MX", "MXN"],
    ["JP", "JPY"],
    ["SG", "SGD"],
  ] as const)("%s is priced in %s", (code, currency) => expect(currencyOf(code)).toBe(currency));
});

describe("what each provider is asked", () => {
  it("sends Google the country and language, and the Amazon store of that country", () => {
    expect(countryOf("FR")).toMatchObject({ gl: "fr", hl: "fr", amazonDomain: "amazon.fr" });
    expect(countryOf("GB")).toMatchObject({ gl: "gb", amazonDomain: "amazon.co.uk" });
    expect(countryOf("IN")).toMatchObject({ gl: "in", amazonDomain: "amazon.in" });
    expect(countryOf("AE")).toMatchObject({ amazonDomain: "amazon.ae" });
    expect(countryOf("SA")).toMatchObject({ amazonDomain: "amazon.sa" });
  });

  it("searches a country that has an Amazon store as itself", () => {
    expect(searchMarketOf("DE").code).toBe("DE");
    expect(amazonFallbackNote("DE")).toBeNull();
  });

  it.each([
    ["PK", "Pakistan"],
    ["BD", "Bangladesh"],
  ] as const)("searches %s worldwide, and says so", (code, name) => {
    expect(searchMarketOf(code)).toMatchObject({ code: "WW", currency: "USD", amazonDomain: "amazon.com" });
    expect(amazonFallbackNote(code)).toBe(`Amazon data not available for ${name}, showing global results.`);
  });
});
