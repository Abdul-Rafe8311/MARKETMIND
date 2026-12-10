/** Links in a report's section bar. Each id is on a section of the page. */
export type SectionLink = { id: string; label: string };

const FREE_SECTIONS: SectionLink[] = [
  { id: "verdict", label: "Verdict" },
  { id: "market", label: "Market" },
  { id: "rivals", label: "Rivals" },
];

export const LOCKED_SECTIONS: SectionLink[] = [...FREE_SECTIONS, { id: "strategy", label: "How to win" }];

export const PAID_SECTIONS: SectionLink[] = [
  ...FREE_SECTIONS,
  { id: "customers", label: "Customers" },
  { id: "strategy", label: "How to win" },
];
