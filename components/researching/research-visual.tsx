import { FileText, Store } from "lucide-react";
import type { ReactNode } from "react";
import { SourceMark } from "@/components/landing/source-mark";
import type { Scan, ScanName } from "@/lib/schemas/report";
import type { SearchProgress } from "@/lib/schemas/progress";
import { countListings, type StageState } from "@/lib/workflow";
import { cn, pluralise } from "@/lib/utils";
import { Well } from "./agent-panel";

type Source = { label: string; names: ScanName[]; icon: ReactNode };

const SOURCES: Source[] = [
  { label: "Google Shopping", names: ["Walmart", "eBay", "Target", "Etsy", "Other"], icon: <SourceMark id="google" /> },
  { label: "Amazon", names: ["Amazon"], icon: <SourceMark id="amazon" /> },
  { label: "TikTok", names: ["TikTok"], icon: <SourceMark id="tiktok" /> },
  { label: "Shopify stores", names: ["Shopify"], icon: <Store aria-hidden className="size-5" /> },
];

const PAGES = 6;

export function ResearchVisual({ search, state }: { search: SearchProgress; state: StageState }) {
  const { scans, product } = search;
  const over = scans.filter(({ status }) => status !== "scanning").length;
  const filed = state === "completed" ? PAGES : scans.length ? Math.floor((over / scans.length) * PAGES) : 0;
  return (
    <Well className="flex flex-1 flex-col">
      <ul className="grid grid-cols-4 gap-2">
        {SOURCES.map((source) => (
          <SourceTile key={source.label} source={source} scans={scans} />
        ))}
      </ul>
      <p className="mt-4 flex items-baseline gap-2">
        <span className="type-display text-4xl text-agent tabular-nums">{countListings(search)}</span>
        <span className="text-sm text-muted">listings collected</span>
      </p>
      <p className="mt-2 text-sm">
        {scans.length > 0 ? `Checked ${over} of ${pluralise(scans.length, "source")}` : product ? "Opening sources" : "Working out what it is"}
      </p>
      {product && <p className="mt-1 line-clamp-2 text-sm text-muted">Looking for {product}</p>}
      <Pages filed={filed} working={state === "running"} />
    </Well>
  );
}

function SourceTile({ source: { label, names, icon }, scans }: { source: Source; scans: Scan[] }) {
  const mine = scans.filter(({ name }) => names.includes(name));
  const searching = mine.some(({ status }) => status === "scanning");
  const found = mine.some(({ status }) => status === "found");
  const state = searching ? "searching" : found ? "found" : mine.length ? "nothing found" : "not started";
  return (
    <li
      title={`${label}: ${state}`}
      className={cn(
        "grid aspect-square place-items-center rounded-2xl border transition duration-500",
        searching || found ? "border-agent bg-agent/15 text-agent" : "border-ink/10 bg-ink/5 text-muted",
        searching && "animate-pulse",
        found && "shadow-[0_0_14px_color-mix(in_oklab,var(--agent)_45%,transparent)]",
      )}
    >
      {icon}
      <span className="sr-only">
        {label}: {state}
      </span>
    </li>
  );
}

/** Pages filling up as sources are read. */
function Pages({ filed, working }: { filed: number; working: boolean }) {
  return (
    <div aria-hidden className="mt-auto grid grid-cols-3 gap-x-2 gap-y-3 border-t border-ink/10 pt-4">
      {Array.from({ length: PAGES }, (_, index) => (
        <span key={index} className="flex items-center gap-1">
          <FileText
            className={cn("size-9 shrink-0 transition-colors duration-500", index < filed ? "text-agent" : "text-muted/50")}
            strokeWidth={1.4}
          />
          {index % 3 < 2 && (
            <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <span
                className={cn(
                  "absolute inset-0 bg-linear-to-r from-flow-from to-flow-to transition-transform duration-700",
                  index < filed ? "translate-x-0" : "-translate-x-full",
                  working && index === filed && "animate-scan",
                )}
              />
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
