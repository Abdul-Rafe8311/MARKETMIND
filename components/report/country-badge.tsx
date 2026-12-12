import { countryOf, type CountryCode } from "@/lib/countries";

/** "Researched for: France", small, beside the other facts. */
export function CountryBadge({ country }: { country: CountryCode }) {
  const { flag, name } = countryOf(country);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/30 px-3 py-0.5 text-sm font-semibold text-ink">
      <span aria-hidden>{flag}</span>
      Researched for: {name}
    </span>
  );
}
