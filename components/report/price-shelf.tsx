"use client";

import { ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import type { Competitor, Market } from "@/lib/schemas/report";
import { assignRows } from "@/lib/shelf-layout";
import { formatCount, formatPrice } from "@/lib/utils";

const LABEL_HEIGHT = 22;
const ROW_HEIGHT = 36;
const INK = "var(--color-ink)";

type Ticket = Competitor & { row: number };
type PriceShelfProps = {
  competitors: Competitor[];
  market: Market;
  /** Part of the paid strategy. Never pass it for someone who can't see that. */
  suggestedPrice?: number;
};

/** Every competitor's price, hung from a shelf rail at its true position. */
export function PriceShelf({ competitors, market, suggestedPrice }: PriceShelfProps) {
  const sorted = competitors.toSorted((a, b) => a.price - b.price);
  const rows = assignRows(sorted.map((item) => item.price));
  const tickets: Ticket[] = sorted.map((item, index) => ({ ...item, row: rows[index] + 1 }));
  const rowCount = Math.max(...rows, 0) + 1;

  const prices = [...sorted.map((item) => item.price), market.medianPrice, ...(suggestedPrice ? [suggestedPrice] : [])];
  const padding = (Math.max(...prices) - Math.min(...prices)) * 0.06 || 1;
  const domain: [number, number] = [Math.max(0, Math.min(...prices) - padding), Math.max(...prices) + padding];
  // The two labels sit on separate lines, so close prices can't overlap.
  const railY = suggestedPrice ? LABEL_HEIGHT * 2 + 14 : LABEL_HEIGHT + 14;

  return (
    <figure>
      <div style={{ height: railY + rowCount * ROW_HEIGHT + 62 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: railY, right: 16, bottom: 0, left: 16 }}>
            <XAxis
              type="number"
              dataKey="price"
              domain={domain}
              tickFormatter={(value: number) => `$${Math.round(value)}`}
              tickCount={5}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--color-muted)", fontSize: 14 }}
            />
            <YAxis type="number" dataKey="row" domain={[0, rowCount + 0.6]} reversed hide allowDataOverflow />
            <ReferenceLine y={0} stroke={INK} strokeWidth={8} />
            <ReferenceLine
              x={market.medianPrice}
              stroke={INK}
              strokeDasharray="4 4"
              label={{
                ...labelAt(market.medianPrice, domain),
                value: `Typical ${formatPrice(market.medianPrice)}`,
                fontWeight: 600,
              }}
            />
            {suggestedPrice && (
              <ReferenceLine
                x={suggestedPrice}
                stroke="var(--color-go)"
                strokeWidth={3}
                label={{
                  ...labelAt(suggestedPrice, domain),
                  dy: -LABEL_HEIGHT,
                  value: `Sell yours at ${formatPrice(suggestedPrice)}`,
                  fill: "var(--color-go)",
                  fontWeight: 800,
                }}
              />
            )}
            <Tooltip
              cursor={false}
              isAnimationActive={false}
              offset={18}
              allowEscapeViewBox={{ x: false, y: true }}
              wrapperStyle={{ zIndex: 10 }}
              content={<TicketTooltip />}
            />
            <Scatter data={tickets} shape={<PriceTicket railY={railY} />} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-sm text-muted">
        Each ticket is a leading competitor, placed by price. Hover or tap one to see whose it is. A gap could be your
        opening.
      </figcaption>
    </figure>
  );
}

/** Keeps a label near either end from running off the chart. */
function labelAt(price: number, [min, max]: [number, number]) {
  const position = (price - min) / (max - min);
  const textAnchor = position < 0.2 ? "start" : position > 0.8 ? "end" : "middle";
  return { position: "top", offset: 12, fill: INK, fontSize: 14, textAnchor } as const;
}

/** Recharts supplies the position. */
function PriceTicket({ cx = 0, cy = 0, railY }: { cx?: number; cy?: number; railY: number }) {
  return (
    <g className="group cursor-pointer">
      <line x1={cx} x2={cx} y1={railY} y2={cy - 10} stroke={INK} strokeWidth={1} opacity={0.35} />
      <rect x={cx - 16} y={cy - 17} width={32} height={34} fill="transparent" />
      <path
        d={`M${cx - 10} ${cy - 13}h14l6 6v20h-20z`}
        stroke={INK}
        strokeWidth={2}
        strokeLinejoin="round"
        className="fill-ticket transition-colors duration-150 group-hover:fill-ink"
      />
      <circle cx={cx} cy={cy - 6} r={2.5} className="fill-ink transition-colors duration-150 group-hover:fill-ticket" />
    </g>
  );
}

type TooltipProps = { active?: boolean; payload?: { payload: Ticket }[] };

function TicketTooltip({ active, payload }: TooltipProps) {
  const ticket = payload?.[0]?.payload;
  if (!active || !ticket) return null;
  const { price, store, name, rating, reviewCount } = ticket;
  return (
    <div className="ticket-shape max-w-52 bg-panel p-4 pr-7 text-sm text-on-panel">
      <p className="font-semibold">{store}</p>
      <p className="label-type mt-1 text-3xl text-ticket">{formatPrice(price)}</p>
      <p className="mt-2">
        {rating === null ? "No rating" : `${rating.toFixed(1)} stars`}
        {reviewCount !== null && `, ${formatCount(reviewCount)} reviews`}
      </p>
      <p className="mt-1 line-clamp-2 text-on-panel/75">{name}</p>
    </div>
  );
}
