import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { SAMPLES } from "@/lib/samples";
import { formatCompact, formatCount } from "@/lib/utils";
import { ProductSearch } from "./product-search";
import { WorldMap } from "./world-map";

const PLACES = ["Amazon", "Walmart", "eBay", "Target", "Etsy", "Shopify", "TikTok", "Reddit"];

const total = (field: "competitorCount" | "reviewVolume"): number =>
  SAMPLES.reduce((sum, { report }) => sum + report.result.market[field], 0);

const STATS = [
  { value: String(PLACES.length), label: "marketplaces and communities checked" },
  { value: formatCount(total("competitorCount")), label: `listings found in our ${SAMPLES.length} sample reports` },
  { value: formatCompact(total("reviewVolume")), label: "customer reviews behind those listings" },
  { value: String(PLANS.free.reports), label: "free reports a month, no card needed" },
];

/** Starts behind the floating bar, so the map reaches the top of the screen. */
export function Hero({ sampleHref }: { sampleHref: string }) {
  return (
    <section className="relative -mt-18 overflow-hidden pb-14">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_70%_at_0%_25%,rgb(var(--map-west)/0.2),transparent),radial-gradient(60%_80%_at_100%_35%,rgb(var(--map-east)/0.26),transparent)]" />
      <WorldMap className="absolute inset-0" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[75%] bg-linear-to-t from-paper from-35% via-paper/75 to-transparent lg:h-[70%] lg:from-15% lg:via-paper/55" />
      <div className="relative mx-auto flex min-h-[54rem] max-w-[1304px] flex-col justify-end px-4 pt-[21rem] sm:px-8 lg:min-h-[max(52rem,100svh)] lg:pt-[19rem]">
        <div className="grid items-end gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <h1 className="display-type -ml-[0.04em] text-[clamp(3rem,13.5vw,5.5rem)] lg:text-[clamp(5rem,7.6vw,7.75rem)]">
            Know Before You&nbsp;Stock.
          </h1>
          <div>
            <p className="max-w-[46ch] text-lg leading-relaxed text-ink/90 lg:text-xl">
              Discover what sells, understand your competitors and uncover customer demand before investing in a product.
            </p>
            <ProductSearch className="mt-6" />
            <Button asChild variant="outline" className="mt-4 border border-ink/30 bg-paper/60 hover:border-ink hover:bg-ink/10">
              <Link href={sampleHref}>Explore Sample Report</Link>
            </Button>
          </div>
        </div>
        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-7 border-t border-ink/15 py-8 lg:grid-cols-4">
          {STATS.map(({ value, label }) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 max-w-[24ch] text-sm text-ink/75 sm:text-base">{label}</dt>
              <dd className="display-type text-4xl tabular-nums sm:text-5xl">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
