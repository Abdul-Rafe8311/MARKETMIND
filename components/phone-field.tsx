import { ChevronDown } from "lucide-react";
import { Field, errorProps } from "@/components/field";
import { Input } from "@/components/ui/input";
import { COUNTRIES } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type PhoneValue = { country: string; number: string };

/** Country code picker and number. The picker is a native select, so it works well on phones. */
export function PhoneField({
  id,
  value,
  error,
  onChange,
  onBlur,
}: {
  id: string;
  value: PhoneValue;
  error?: string | null;
  onChange: (value: PhoneValue) => void;
  onBlur?: () => void;
}) {
  return (
    <Field id={id} label="Phone number" error={error} hint="Used only to contact you. We don't send codes.">
      <div className="flex gap-2">
        <div className="relative w-[9.5rem] shrink-0">
          <select
            aria-label="Country code"
            name="country"
            value={value.country}
            onChange={(event) => onChange({ ...value, country: event.target.value })}
            className={cn(
              "min-h-12 w-full min-w-0 appearance-none rounded-full border border-ink/30 bg-paper pr-11 pl-5 text-base text-ink transition-colors hover:border-ink",
              error && "border-nogo",
            )}
          >
            {COUNTRIES.map(({ iso, name, dial }) => (
              <option key={iso} value={iso}>
                +{dial} {name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink" />
        </div>
        <Input
          id={id}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="300 1234567"
          value={value.number}
          onChange={(event) => onChange({ ...value, number: event.target.value })}
          onBlur={onBlur}
          className={error ? "border-nogo" : undefined}
          {...errorProps(id, error)}
        />
      </div>
    </Field>
  );
}
