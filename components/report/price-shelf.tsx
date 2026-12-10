"use client";

import { ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import type { Competitor, Market } from "@/lib/schemas/report";
import { assignRows } from "@/lib/shelf-layout";
import { formatCount, formatPrice } from "@/lib/utils";

const RAIL_Y = 36;
const ROW_HEIGHT = 36;
const INK = "var(--color-ink)";

type Ticket = Competitor & { row: number };

/** Every competitor's price, hung from a shelf rail at its true position. */
export function PriceShelf({ competitors, market }: { competitors: Competitor[]; market: Market }) {
  const sorted = competitors.toSorted((a, b) => a.price - b.price);
  const rows = assignRows(sorted.map((item) => item.price));
  const tickets: Ticket[] = sorted.map((item, index) => ({ ...item, row: rows[index] + 1 }));
  const rowCount = Math.max(...rows, 0) + 1;
  const prices = [...sorted.map((item) => item.price), market.medianPrice];
  const padding = (Math.max(...prices) - Math.min(...prices)) * 0.06 || 1;

  return (
    <figure>
      <div style={{ height: RAIL_Y + rowCount * ROW_HEIGHT + 62 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: RAIL_Y, right: 16, bottom: 0, left: 16 }}>
            <XAxis
              type="number"
              dataKey="price"
              domain={[Math.max(0, Math.min(...prices) - padding), Math.max(...prices) + padding]}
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
              label={{ value: `Median ${formatPrice(market.medianPrice)}`, position: "top", offset: 12, fill: INK, fontSize: 14, fontWeight: 600 }}
            />
            <Tooltip cursor={false} isAnimationActive={false} content={<TicketTooltip />} />
            <Scatter data={tickets} shape={<PriceTicket />} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-sm text-muted">
        Each ticket is a leading competitor, placed by price. A gap could be your opening.
      </figcaption>
    </figure>
  );
}

/** Recharts supplies the position. */
function PriceTicket({ cx = 0, cy = 0 }: { cx?: number; cy?: number }) {
  return (
    <g>
      <line x1={cx} x2={cx} y1={RAIL_Y} y2={cy - 10} stroke={INK} strokeWidth={1} opacity={0.35} />
      <rect x={cx - 16} y={cy - 17} width={32} height={34} fill="transparent" />
      <path
        d={`M${cx - 10} ${cy - 13}h14l6 6v20h-20z`}
        fill="var(--color-ticket)"
        stroke={INK}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={cx} cy={cy - 6} r={2.5} fill={INK} />
    </g>
  );
}

type TooltipProps = { active?: boolean; payload?: { payload: Ticket }[] };

function TicketTooltip({ active, payload }: TooltipProps) {
  const ticket = payload?.[0]?.payload;
  if (!active || !ticket) return null;
  return (
    <div className="max-w-60 border-2 border-ink bg-paper p-3 text-sm">
      <p className="label-type text-2xl">{formatPrice(ticket.price)}</p>
      <p className="mt-1 line-clamp-2 font-semibold">{ticket.name}</p>
      <p className="text-muted">
        {ticket.store}
        {ticket.reviewCount !== null && `, ${formatCount(ticket.reviewCount)} reviews`}
      </p>
    </div>
  );
}
