/** Hyphens and spaces the models like to use, which the PDF font doesn't have. */
const REPLACEMENTS: [RegExp, string][] = [
  [/[\u2010\u2011\u2012\u2212]/g, "-"],
  [/[\u00a0\u2007-\u200a\u202f]/g, " "],
];

// What the PDF's built-in font can draw: Latin letters plus common punctuation.
const UNSUPPORTED = /[^\u0020-\u007e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]/g;

/** Text the PDF font can draw, so nothing comes out as garbled symbols. */
export function pdfText(text: string): string {
  const replaced = REPLACEMENTS.reduce((result, [pattern, plain]) => result.replace(pattern, plain), text);
  return replaced.replace(UNSUPPORTED, "").replace(/ {2,}/g, " ").trim();
}
