import { Store } from "lucide-react";
import type { ReactNode } from "react";
import { siEbay, siEtsy, siGoogle, siReddit, siTiktok, type SimpleIcon } from "simple-icons";
import { cn } from "@/lib/utils";
import { SourceMark } from "./source-mark";

// Simple Icons has no Amazon or Walmart.
const SOURCES: { name: string; icon: ReactNode }[] = [
  { name: "Amazon", icon: <SourceMark id="amazon" className="size-6" /> },
  { name: "Google Shopping", icon: <BrandIcon icon={siGoogle} /> },
  { name: "Walmart", icon: <Store aria-hidden className="size-6" /> },
  { name: "eBay", icon: <BrandIcon icon={siEbay} className="size-9" /> },
  { name: "Etsy", icon: <BrandIcon icon={siEtsy} /> },
  { name: "TikTok", icon: <BrandIcon icon={siTiktok} /> },
  { name: "Reddit", icon: <BrandIcon icon={siReddit} /> },
];

/** Where the evidence comes from, sliding past. Stops under the pointer. */
export function SourceMarquee() {
  return (
    <div className="flex items-center gap-5 text-white/70 sm:gap-8">
      <p className="shrink-0 text-sm sm:text-base">Data from</p>
      <div className="group min-w-0 flex-1 overflow-hidden mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
          {/* Two copies, each wider than the gap, so the loop has no seam. */}
          <SourceList />
          <SourceList hidden />
        </div>
      </div>
    </div>
  );
}

function SourceList({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden} className="flex shrink-0">
      {SOURCES.map(({ name, icon }) => (
        <li key={name} className="mr-12 flex items-center gap-3 text-lg font-semibold whitespace-nowrap sm:mr-16">
          {icon}
          {name}
        </li>
      ))}
    </ul>
  );
}

function BrandIcon({ icon, className }: { icon: SimpleIcon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={cn("size-6 shrink-0", className)}>
      <path d={icon.path} />
    </svg>
  );
}
