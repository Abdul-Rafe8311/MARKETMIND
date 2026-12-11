import { describe, expect, it } from "vitest";
import { checkEmail, checkName, checkPhone, COUNTRIES, DEFAULT_COUNTRY } from "@/lib/phone";

describe("the country picker", () => {
  it("starts on Pakistan, +92", () => {
    expect(DEFAULT_COUNTRY).toBe("PK");
    expect(COUNTRIES[0]).toMatchObject({ iso: "PK", dial: "92" });
  });
});

describe("checkPhone", () => {
  it("turns a Pakistani mobile into international form, with or without the leading 0 and spaces", () => {
    for (const typed of ["300 1234567", "0300 1234567", "0300-1234567", "(300) 1234567"]) {
      expect(checkPhone("PK", typed)).toEqual({ ok: true, value: "+923001234567" });
    }
  });

  it("refuses Pakistani numbers that aren't mobiles or are the wrong length", () => {
    for (const typed of ["200 1234567", "300 123456", "300 12345678"]) {
      expect(checkPhone("PK", typed)).toMatchObject({ ok: false });
    }
  });

  it("checks other countries by their length", () => {
    expect(checkPhone("US", "415 555 2671")).toEqual({ ok: true, value: "+14155552671" });
    expect(checkPhone("US", "415 555")).toMatchObject({ ok: false, error: expect.stringContaining("10 digits") });
    expect(checkPhone("GB", "7911 123456")).toEqual({ ok: true, value: "+447911123456" });
  });

  it("explains a number typed with the country code, or with letters", () => {
    expect(checkPhone("PK", "+92 300 1234567")).toMatchObject({ ok: false, error: expect.stringContaining("country code") });
    expect(checkPhone("PK", "0092 300 1234567")).toMatchObject({ ok: false });
    expect(checkPhone("PK", "300 abc4567")).toMatchObject({ ok: false, error: expect.stringContaining("digits only") });
  });

  it("needs a number and a country that exists", () => {
    expect(checkPhone("PK", "  ")).toMatchObject({ ok: false });
    expect(checkPhone("XX", "3001234567")).toMatchObject({ ok: false });
  });

  it("always produces something the database accepts", () => {
    for (const { iso, min } of COUNTRIES) {
      const result = checkPhone(iso, iso === "PK" ? "3001234567" : "5".repeat(min));
      expect(result.ok && /^\+[0-9]{7,15}$/.test(result.value)).toBe(true);
    }
  });
});

describe("checkName and checkEmail", () => {
  it("tidies a name and asks for a real one", () => {
    expect(checkName("  Sam   Seller ")).toEqual({ ok: true, value: "Sam Seller" });
    expect(checkName("S")).toMatchObject({ ok: false });
    expect(checkName("x".repeat(81))).toMatchObject({ ok: false });
  });

  it("spots an address that can't be right", () => {
    expect(checkEmail("sam@shop.com")).toEqual({ ok: true, value: "sam@shop.com" });
    for (const bad of ["", "sam", "sam@", "sam@shop", "sam @shop.com"]) expect(checkEmail(bad)).toMatchObject({ ok: false });
  });
});
