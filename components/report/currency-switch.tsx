"use client";

import { CURRENCIES } from "@/lib/countries";
import { currencyNote, formatMoney, isCurrency } from "@/lib/currency";
import { PillListbox, type PillOption } from "@/components/ui/pill-listbox";
import { useCurrency } from "./currency-context";

const OPTIONS: PillOption[] = CURRENCIES.map((code) => ({
  value: code,
  label: code,
  detail: formatMoney(1, code).replace(/[\d.,\s]/g, ""),
}));

/** Changes the currency prices are shown in. Display only. */
export function CurrencySwitch() {
  const { wanted, setWanted } = useCurrency();
  return (
    <PillListbox
      options={OPTIONS}
      value={wanted}
      onChange={(code) => isCurrency(code) && setWanted(code)}
      label="Show prices in"
      searchPlaceholder="Search currencies"
      className="w-36"
      trigger={<span className="truncate">{wanted}</span>}
    />
  );
}

/** The line under the prices. Says what was done to them, or that the exchange rate couldn't be loaded. */
export function CurrencyNote() {
  const { original, wanted, money } = useCurrency();
  const note = currencyNote(original, wanted, money);
  return note && <p className="text-sm text-muted">{note}</p>;
}
