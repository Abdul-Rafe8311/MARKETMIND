const TICKET_SPACING = 0.06;
const MAX_ROWS = 5;

/**
 * Gives each price a row so neighbouring tickets don't overlap. Prices within
 * `spacing` (a share of the shelf's width) of each other hang on different rows.
 */
export function assignRows(sortedPrices: number[], spacing = TICKET_SPACING): number[] {
  const range = (sortedPrices.at(-1) ?? 0) - (sortedPrices[0] ?? 0) || 1;
  const lastPriceInRow: number[] = [];

  return sortedPrices.map((price, index) => {
    const isFree = (last: number | undefined) => last === undefined || (price - last) / range >= spacing;
    const firstFree = Array.from({ length: MAX_ROWS }, (_, row) => row).find((row) => isFree(lastPriceInRow[row]));
    const row = firstFree ?? index % MAX_ROWS;
    lastPriceInRow[row] = price;
    return row;
  });
}
