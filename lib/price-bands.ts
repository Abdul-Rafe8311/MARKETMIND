export type PriceBand = { from: number; count: number };

/** Splits prices into equal bands, so it's clear where most sellers sit. */
export function priceBands(prices: number[], bands: number): PriceBand[] {
  if (prices.length === 0) return [];
  const min = Math.min(...prices);
  const width = (Math.max(...prices) - min) / bands || 1;
  const counts = Array.from({ length: bands }, (_, index) => ({ from: min + index * width, count: 0 }));
  for (const price of prices) counts[Math.min(bands - 1, Math.floor((price - min) / width))].count += 1;
  return counts;
}
