import { priceBands } from "@/lib/price-bands";
import type { CompetitorsProgress } from "@/lib/schemas/progress";
import type { CurrencyCode } from "@/lib/countries";
import { formatMoney } from "@/lib/currency";
import { formatCompact, formatPrice } from "@/lib/utils";
import type { StageState } from "@/lib/workflow";
import { Well } from "./agent-panel";

const BANDS = 6;
const CHART = { width: 200, height: 70 };

export function AnalysisVisual({ findings: { market, competitors, candidates, currency }, state }: { findings: CompetitorsProgress; state: StageState }) {
  const prices = competitors.map(({ price }) => price).sort((a, b) => a - b);
  const comparing = candidates === undefined ? "" : `${candidates} to compare`;
  return (
    <>
      <Well title="Top rivals by price" aside={market ? "" : comparing} className="flex flex-1 flex-col">
        {prices.length > 0 ? <Bars prices={prices} currency={currency} /> : <NoData working={state === "running"} />}
      </Well>
      <Well title="Their prices, low to high" className="flex flex-1 flex-col">
        {prices.length > 1 ? <Line prices={prices} currency={currency} /> : <NoData working={state === "running"} />}
      </Well>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Metric label="Rivals" value={market && formatCompact(market.competitorCount)} />
        <Metric label="Typical" value={market && formatPrice(market.medianPrice, currency)} />
        <Metric label="Reviews" value={market && formatCompact(market.reviewVolume)} />
      </dl>
    </>
  );
}

function Bars({ prices, currency }: { prices: number[]; currency: CurrencyCode }) {
  const bands = priceBands(prices, BANDS);
  const most = Math.max(...bands.map(({ count }) => count));
  return (
    <ul className="flex min-h-24 flex-1 items-end gap-1.5">
      {bands.map(({ from, count }, index) => (
        <li key={from} className="flex h-full flex-1 flex-col justify-end text-center">
          <span className="sr-only">
            {count} from {formatPrice(from, currency)}
          </span>
          <span aria-hidden className="text-xs text-muted">
            {count || ""}
          </span>
          <span
            aria-hidden
            style={{ height: `${(count / most) * 70}%`, animationDelay: `${index * 80}ms` }}
            className="min-h-0.5 animate-lift rounded-t-sm bg-agent"
          />
          <span aria-hidden className="mt-1 text-[0.7rem] text-muted">
            {formatMoney(from, currency, { whole: true })}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Line({ prices, currency }: { prices: number[]; currency: CurrencyCode }) {
  const { width, height } = CHART;
  const [low, high] = [prices[0], prices[prices.length - 1]];
  const points = prices.map((price, index) => [
    4 + (index / (prices.length - 1)) * (width - 8),
    height - 6 - ((price - low) / (high - low || 1)) * (height - 14),
  ]);
  const line = points.map((point) => point.join(",")).join(" ");
  return (
    <>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`From ${formatPrice(low, currency)} to ${formatPrice(high, currency)}`} className="w-full">
        <polygon points={`4,${height} ${line} ${width - 4},${height}`} className="animate-appear fill-agent/15" />
        <polyline points={line} pathLength={100} className="animate-fill-ring fill-none stroke-agent" strokeWidth={2} strokeDasharray="100 100" />
        {points.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r={2.6} className="animate-appear fill-card stroke-agent" strokeWidth={1.5} />
        ))}
      </svg>
      <p aria-hidden className="mt-1 flex justify-between text-xs text-muted">
        <span>{formatPrice(low, currency)}</span>
        <span>{formatPrice(high, currency)}</span>
      </p>
    </>
  );
}

/** Empty chart lines. Nothing is drawn until there are real prices. */
function NoData({ working }: { working: boolean }) {
  return (
    <div className="relative grid min-h-24 flex-1 place-items-center overflow-hidden rounded">
      <span aria-hidden className="absolute inset-x-0 inset-y-2 flex flex-col justify-between">
        {[1, 2, 3, 4].map((row) => (
          <span key={row} className="h-px bg-ink/10" />
        ))}
      </span>
      {working && (
        <span aria-hidden className="absolute inset-0 -translate-x-full animate-scan bg-linear-to-r from-transparent via-agent/25 to-transparent" />
      )}
      <span className="relative text-sm text-muted">{working ? "Comparing prices" : "No prices yet"}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="flex flex-col-reverse rounded-2xl border border-ink/10 bg-paper/45 px-1 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate font-bold tabular-nums">{value ?? "–"}</dd>
    </div>
  );
}
