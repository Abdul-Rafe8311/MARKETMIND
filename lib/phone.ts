/** Contact details: checked the same way in the browser, on the server and by the database. Contact info only, nothing is verified. */

type Country = { iso: string; name: string; dial: string; min: number; max: number };

const DEFAULT_LENGTH = { min: 6, max: 12 };

const country = (iso: string, name: string, dial: string, min = DEFAULT_LENGTH.min, max = DEFAULT_LENGTH.max): Country => ({
  iso,
  name,
  dial,
  min,
  max,
});

export const DEFAULT_COUNTRY = "PK";

/** Pakistan first, as the default; the rest follow alphabetically. */
export const COUNTRIES: readonly Country[] = [
  country("PK", "Pakistan", "92", 10, 10),
  country("AF", "Afghanistan", "93", 9, 9),
  country("AU", "Australia", "61", 9, 9),
  country("BH", "Bahrain", "973", 8, 8),
  country("BD", "Bangladesh", "880", 10, 10),
  country("BR", "Brazil", "55", 10, 11),
  country("CA", "Canada", "1", 10, 10),
  country("CN", "China", "86", 11, 11),
  country("EG", "Egypt", "20", 10, 10),
  country("FR", "France", "33", 9, 9),
  country("DE", "Germany", "49", 10, 11),
  country("IN", "India", "91", 10, 10),
  country("ID", "Indonesia", "62", 9, 12),
  country("IE", "Ireland", "353", 9, 9),
  country("IT", "Italy", "39", 9, 11),
  country("JP", "Japan", "81", 10, 10),
  country("KE", "Kenya", "254", 9, 9),
  country("KW", "Kuwait", "965", 8, 8),
  country("MY", "Malaysia", "60", 9, 10),
  country("MX", "Mexico", "52", 10, 10),
  country("NL", "Netherlands", "31", 9, 9),
  country("NZ", "New Zealand", "64", 8, 10),
  country("NG", "Nigeria", "234", 10, 10),
  country("OM", "Oman", "968", 8, 8),
  country("PH", "Philippines", "63", 10, 10),
  country("QA", "Qatar", "974", 8, 8),
  country("SA", "Saudi Arabia", "966", 9, 9),
  country("SG", "Singapore", "65", 8, 8),
  country("ZA", "South Africa", "27", 9, 9),
  country("KR", "South Korea", "82", 9, 10),
  country("ES", "Spain", "34", 9, 9),
  country("SE", "Sweden", "46", 7, 9),
  country("TR", "Turkey", "90", 10, 10),
  country("AE", "United Arab Emirates", "971", 9, 9),
  country("GB", "United Kingdom", "44", 10, 10),
  country("US", "United States", "1", 10, 10),
];

export const NAME_MAX = 80;

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkName(input: string): Checked<string> {
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length < 2) return { ok: false, error: "Enter your full name." };
  if (name.length > NAME_MAX) return { ok: false, error: `Use ${NAME_MAX} characters or fewer.` };
  return { ok: true, value: name };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function checkEmail(input: string): Checked<string> {
  const email = input.trim();
  if (!email) return { ok: false, error: "Enter your email." };
  if (!EMAIL.test(email)) return { ok: false, error: "That doesn't look like an email address. Check for typos." };
  return { ok: true, value: email };
}

/** The number in international form, like +923001234567. The country code comes from the picker, so the number is typed without it. */
export function checkPhone(iso: string, input: string): Checked<string> {
  const picked = COUNTRIES.find((entry) => entry.iso === iso);
  if (!picked) return { ok: false, error: "Choose a country." };
  const typed = input.trim();
  if (!typed) return { ok: false, error: "Enter your phone number." };
  if (/^(\+|00)/.test(typed)) return { ok: false, error: `The country code is picked on the left. Type the number without +${picked.dial}.` };
  if (/[^\d\s()-]/.test(typed)) return { ok: false, error: "Use digits only. Spaces and dashes are fine." };

  // A leading 0 is how the number is dialled at home, and is dropped when the country code is added.
  const national = typed.replace(/\D/g, "").replace(/^0+/, "");
  if (picked.iso === "PK" && !/^3\d{9}$/.test(national)) return { ok: false, error: "Pakistani mobile numbers look like 300 1234567." };
  if (national.length < picked.min || national.length > picked.max) {
    const wanted = picked.min === picked.max ? `${picked.min}` : `${picked.min} to ${picked.max}`;
    return { ok: false, error: `${picked.name} numbers have ${wanted} digits after the country code.` };
  }
  return { ok: true, value: `+${picked.dial}${national}` };
}
