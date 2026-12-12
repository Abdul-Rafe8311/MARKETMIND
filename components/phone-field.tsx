import { ChevronDown } from "lucide-react";
import { Field, errorProps } from "@/components/field";
import { Input } from "@/components/ui/input";
import { COUNTRIES } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type PhoneValue = { country: string; number: string };

/** Country code picker and number. The picker is a native select, so it works well on phones. Closed, it shows only the code. */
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
  const selected = COUNTRIES.find(({ iso }) => iso === value.country);
  return (
    <Field id={id} label="Phone number" error={error} hint="Used only to contact you. We don't send codes.">
      <div className="flex gap-2">
        <div
          className={cn(
            "relative flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-ink/30 bg-paper pr-4 pl-5 text-base whitespace-nowrap text-ink transition-colors focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand hover:border-ink",
            error && "border-nogo",
          )}
        >
          <span aria-hidden>+{selected?.dial}</span>
          <ChevronDown aria-hidden className="size-4" />
          <select
            aria-label="Country code"
            name="country"
            value={value.country}
            onChange={(event) => onChange({ ...value, country: event.target.value })}
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
          >
            {COUNTRIES.map(({ iso, name, dial }) => (
              <option key={iso} value={iso}>
                +{dial} {name}
              </option>
            ))}
          </select>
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
