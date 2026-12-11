import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-ink/8 text-ink",
  brand: "bg-brand text-on-brand",
  go: "bg-go/12 text-go",
  risky: "bg-risky/12 text-risky",
  nogo: "bg-nogo/10 text-nogo",
};

export type BadgeTone = keyof typeof TONES;

/** A small pill of text. */
export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap", TONES[tone], className)}>
      {children}
    </span>
  );
}
