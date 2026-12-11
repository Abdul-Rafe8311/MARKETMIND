import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The shape alone, for a card in another tone. */
export const CARD_SHAPE = "rounded-3xl border border-line p-5 shadow-card sm:p-6";

/** A white card, on any background. */
export const CARD = `tone-light ${CARD_SHAPE}`;

/** A card that opens something. */
export const CARD_LINK = `${CARD} transition duration-200 hover:-translate-y-1 hover:border-brand hover:shadow-lift`;

type CardProps = { as?: "div" | "section" | "li"; title?: string; className?: string; children: ReactNode };

export function Card({ as: Tag = "div", title, className, children }: CardProps) {
  return (
    <Tag className={cn(CARD, className)}>
      {title && <h3 className="type-h3">{title}</h3>}
      {children}
    </Tag>
  );
}
