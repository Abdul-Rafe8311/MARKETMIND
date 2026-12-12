"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatMoney, isCurrency, moneyIn, type Money, type Rates } from "@/lib/currency";
import type { CurrencyCode } from "@/lib/countries";

type CurrencyState = {
  /** What the numbers were found in. */
  original: CurrencyCode;
  /** What the person asked to see. */
  wanted: CurrencyCode;
  setWanted: (currency: CurrencyCode) => void;
  money: Money;
};

const CurrencyContext = createContext<CurrencyState | null>(null);

type CurrencyProviderProps = {
  original: CurrencyCode;
  /** The currency of the researched country, shown until the person picks another. */
  initial: CurrencyCode;
  rates: Rates | null;
  /** Keeps the choice per report, in this browser only. */
  reportId: string;
  children: ReactNode;
};

const storageKey = (reportId: string) => `marketmind:currency:${reportId}`;

/** Holds the display currency for one report page. Display only: nothing is saved on the server. */
export function CurrencyProvider({ original, initial, rates, reportId, children }: CurrencyProviderProps) {
  const [wanted, setWanted] = useState(initial);

  // Read after the first paint, so the server's markup and the browser's agree.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey(reportId));
      if (isCurrency(saved)) setWanted(saved);
    } catch {
      // Storage can be blocked. The choice then lasts until the page is closed.
    }
  }, [reportId]);

  const state = useMemo<CurrencyState>(
    () => ({
      original,
      wanted,
      money: moneyIn(original, wanted, rates),
      setWanted(currency) {
        setWanted(currency);
        try {
          localStorage.setItem(storageKey(reportId), currency);
        } catch {
          // Not being able to remember it is fine.
        }
      },
    }),
    [original, wanted, rates, reportId],
  );
  return <CurrencyContext.Provider value={state}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyState {
  const state = useContext(CurrencyContext);
  if (!state) throw new Error("Money is shown outside a CurrencyProvider");
  return state;
}

/** How to write a price here: in the chosen currency inside a report, in dollars anywhere else. */
export function usePriceFormat(): (amount: number) => string {
  return useContext(CurrencyContext)?.money.format ?? ((amount) => formatMoney(amount, "USD"));
}

/** An amount in the report's currency, shown in the one the person chose. */
export function Price({ value }: { value: number }) {
  return <>{useCurrency().money.format(value)}</>;
}
