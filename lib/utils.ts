import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CurrencyCode } from "./countries";
import { formatMoney } from "./currency";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const integer = new Intl.NumberFormat("en-US");

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const formatPrice = (value: number, currency: CurrencyCode = "USD"): string => formatMoney(value, currency);
export const formatCount = (value: number): string => integer.format(value);

export const formatCompact = (value: number): string => compact.format(value);

export function pluralise(count: number, noun: string): string {
  return `${formatCount(count)} ${noun}${count === 1 ? "" : "s"}`;
}

/** "45s", or "1m 20s". */
export function formatSeconds(seconds: number): string {
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
