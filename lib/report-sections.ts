/** Links in a report's section bar. Each id is on a section of the page. */
export type SectionLink = { id: string; label: string };

const FREE_SECTIONS: SectionLink[] = [
  { id: "verdict", label: "Verdict" },
  { id: "market", label: "Market" },
  { id: "rivals", label: "Rivals" },
];

const SOURCES: SectionLink = { id: "sources", label: "Sources" };

export const LOCKED_SECTIONS: SectionLink[] = [...FREE_SECTIONS, { id: "strategy", label: "How to win" }, SOURCES];

export const PAID_SECTIONS: SectionLink[] = [
  ...FREE_SECTIONS,
  { id: "customers", label: "Customers" },
  { id: "strategy", label: "How to win" },
  SOURCES,
];
