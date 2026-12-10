export type CsvCell = string | number | null;

export function toCsv(rows: CsvCell[][]): string {
  return rows.map((row) => row.map(toCell).join(",")).join("\r\n");
}

function toCell(value: CsvCell): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  // A spreadsheet would run text starting with one of these as a formula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
