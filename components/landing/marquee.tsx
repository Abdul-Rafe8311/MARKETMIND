import {
  Blocks,
  Gavel,
  MessageSquareQuote,
  Package,
  Percent,
  Scissors,
  ShoppingCart,
  Tags,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Chip = { label: string; Icon: LucideIcon };

const CHIPS: Chip[] = [
  { label: "Amazon", Icon: Package },
  { label: "Walmart", Icon: ShoppingCart },
  { label: "eBay", Icon: Gavel },
  { label: "Etsy", Icon: Scissors },
  { label: "Shopify stores", Icon: Blocks },
  { label: "TikTok trend", Icon: TrendingUp },
  { label: "Reviews", Icon: MessageSquareQuote },
  { label: "Profit margin", Icon: Percent },
  { label: "Price range", Icon: Tags },
];

/** An even number, so half the strip can slide away and look the same. Four covers a very wide screen. */
const COPIES = 4;

export function Marquee() {
  return (
    <section aria-label="What every report looks at" className="group overflow-hidden bg-shelf py-10">
      <ul className="sr-only">
        {CHIPS.map(({ label }) => (
          <li key={label}>{label}</li>
        ))}
      </ul>
      <MarqueeRow chips={CHIPS} chipClassName="bg-ticket text-on-ticket" />
      <MarqueeRow chips={CHIPS.toReversed()} chipClassName="bg-panel text-on-panel" className="mt-3 [animation-direction:reverse]" />
    </section>
  );
}

type MarqueeRowProps = { chips: Chip[]; chipClassName: string; className?: string };

function MarqueeRow({ chips, chipClassName, className }: MarqueeRowProps) {
  return (
    <div aria-hidden className={cn("flex w-max animate-marquee group-hover:[animation-play-state:paused]", className)}>
      {Array.from({ length: COPIES }, () => chips).flat().map(({ label, Icon }, index) => (
        <span
          key={index}
          className={cn("tag-shape mr-3 flex items-center gap-2.5 py-3 pr-7 pl-4 text-lg font-bold whitespace-nowrap", chipClassName)}
        >
          <Icon className="size-5" />
          {label}
        </span>
      ))}
    </div>
  );
}
