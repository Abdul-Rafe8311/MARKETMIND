import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A navy card with a thin blue border. */
export function Panel({ title, className, children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-edge bg-card p-5", className)}>
      {title && <h2 className="font-bold">{title}</h2>}
      {children}
    </section>
  );
}
