import { Check, Loader2, Minus, X } from "lucide-react";
import type { Scan, ScanName } from "@/lib/schemas/report";
import { cn, pluralise } from "@/lib/utils";

const LABELS: Partial<Record<ScanName, string>> = { Shopify: "Shopify stores", Other: "Other stores" };
const NOUNS: Partial<Record<ScanName, string>> = { AliExpress: "supplier", TikTok: "video" };

const ICONS = {
  scanning: { Icon: Loader2, style: "bg-ticket text-on-ticket" },
  found: { Icon: Check, style: "bg-ink text-paper" },
  empty: { Icon: Minus, style: "bg-shelf text-muted" },
  unavailable: { Icon: Minus, style: "bg-shelf text-muted" },
  failed: { Icon: X, style: "bg-nogo-fill text-on-nogo" },
};

export function MarketplaceChecklist({ scans }: { scans: Scan[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Marketplaces scanned</h2>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {scans.map((scan) => (
          <ScanRow key={scan.name} scan={scan} />
        ))}
      </ul>
    </section>
  );
}

function ScanRow({ scan }: { scan: Scan }) {
  const { Icon, style } = ICONS[scan.status];
  return (
    <li className="flex items-start gap-3">
      <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center", style)}>
        <Icon aria-hidden className={cn("size-4", scan.status === "scanning" && "animate-spin")} />
      </span>
      <span className="leading-tight">
        <span className="block font-semibold">{LABELS[scan.name] ?? scan.name}</span>
        <span className="text-sm text-muted">{describe(scan)}</span>
      </span>
    </li>
  );
}

function describe({ name, status, count }: Scan): string {
  if (status === "scanning") return "Scanning";
  if (status === "failed") return "Didn't respond";
  if (status === "unavailable") return "Data unavailable";
  if (status === "empty") return "None found";
  return pluralise(count, NOUNS[name] ?? "listing");
}
