"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCurrency } from "./currency-context";

type PricePoint = { day: string; median: number };

export function PriceHistory({ points }: { points: PricePoint[] }) {
  const { format, formatWhole } = useCurrency().money;
  const tick = { fill: "var(--muted)", fontSize: 14 };
  return (
    <div className="mt-5 h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 24, bottom: 0, left: 8 }}>
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={tick} minTickGap={32} />
          <YAxis
            domain={["auto", "auto"]}
            tickFormatter={formatWhole}
            axisLine={false}
            tickLine={false}
            tick={tick}
            width={64}
          />
          <Tooltip formatter={(value) => [format(Number(value)), "Median price"]} />
          <Line dataKey="median" stroke="var(--ink)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
