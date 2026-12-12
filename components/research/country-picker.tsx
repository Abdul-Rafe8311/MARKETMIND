"use client";

import { COUNTRIES, countryOf, parseCountry, type CountryCode } from "@/lib/countries";
import { PillListbox, type PillOption } from "@/components/ui/pill-listbox";
import { cn } from "@/lib/utils";

const OPTIONS: PillOption[] = COUNTRIES.map(({ code, name, flag, currency }) => ({
  value: code,
  label: name,
  mark: flag,
  detail: currency,
}));

type CountryPickerProps = { value: CountryCode; onChange: (country: CountryCode) => void; className?: string };

/** Which country's market to research. The closed pill shows a flag and a short name, so it never overflows. */
export function CountryPicker({ value, onChange, className }: CountryPickerProps) {
  const { flag, short } = countryOf(value);
  return (
    <PillListbox
      options={OPTIONS}
      value={value}
      onChange={(code) => onChange(parseCountry(code))}
      label="Country to research"
      searchPlaceholder="Search countries"
      className={cn("self-start sm:w-44 sm:shrink-0", className)}
      trigger={
        <>
          <span aria-hidden className="text-lg leading-none">
            {flag}
          </span>
          <span className="truncate">{short}</span>
        </>
      }
    />
  );
}
