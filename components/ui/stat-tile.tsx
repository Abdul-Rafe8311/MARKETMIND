import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CARD } from "./card";

type StatTileProps = { label: string; value: ReactNode; note?: ReactNode; className?: string; children?: ReactNode };

/** One number and what it means. Goes inside a <dl>. */
export function StatTile({ label, value, note, className, children }: StatTileProps) {
  return (
    <div className={cn(CARD, className)}>
      <dt className="text-sm font-semibold text-muted">{label}</dt>
      <dd className="type-display mt-3 text-4xl">{value}</dd>
      {note && <dd className="mt-3 text-sm text-muted">{note}</dd>}
      {children && <dd className="mt-4">{children}</dd>}
    </div>
  );
}
