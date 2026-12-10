"use client";

import { useState } from "react";
import { Bar, BarChart, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn, formatCompact, formatPrice } from "@/lib/utils";

export type Metric = {
  key: string;
  label: string;
  kind: "price" | "count";
  /** A value to compare every bar with. */
  marker?: { label: string; value: number };
};
export type BarItem = { name: string; values: Record<string, number | null> };

const ROW_HEIGHT = 40;
const NAME_LENGTH = 22;

/** Items side by side on one measure, with buttons to change which. Items that don't have it are left out. */
export function CompareBars({ metrics, items }: { metrics: Metric[]; items: BarItem[] }) {
  const usable = metrics.filter(({ key }) => items.some(({ values }) => values[key] != null));
  const [selected, setSelected] = useState(usable.at(0)?.key);
  const metric = usable.find(({ key }) => key === selected);
  if (!metric) return null;

  const format = metric.kind === "price" ? formatPrice : formatCompact;
  // Numbered, because two items can share a name and Recharts would merge them.
  const bars = items
    .flatMap(({ name, values }) => (values[metric.key] == null ? [] : [{ name, value: values[metric.key] }]))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .map((bar, index) => ({ ...bar, label: `${index + 1}. ${shorten(bar.name)}` }));

  return (
    <div className="rounded-xl border border-edge bg-card p-4 sm:p-5">
      <div role="group" aria-label="Compare by" className="flex flex-wrap gap-2">
        {usable.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === metric.key}
            onClick={() => setSelected(key)}
            className={cn(
              "min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors",
              key === metric.key ? "bg-ticket text-on-ticket" : "bg-line hover:bg-edge",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4" style={{ height: bars.length * ROW_HEIGHT + 32 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart layout="vertical" data={bars} margin={{ top: 24, right: 64, bottom: 0, left: 0 }}>
            <XAxis type="number" hide domain={[0, (max: number) => Math.max(max, metric.marker?.value ?? 0)]} />
            <YAxis
              type="category"
              dataKey="label"
              width={128}
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--color-muted)", fontSize: 13 }}
            />
            <Tooltip cursor={{ fill: "var(--color-line)", opacity: 0.5 }} content={<BarTooltip format={format} />} />
            <Bar dataKey="value" fill="var(--color-ticket)" radius={[0, 4, 4, 0]} barSize={18} animationDuration={600}>
              <LabelList dataKey="value" position="right" formatter={(value) => format(Number(value))} fill="var(--color-ink)" fontSize={13} />
            </Bar>
            {metric.marker && (
              <ReferenceLine
                x={metric.marker.value}
                stroke="var(--color-ink)"
                strokeDasharray="4 4"
                label={{ value: metric.marker.label, position: "top", fill: "var(--color-ink)", fontSize: 13, fontWeight: 600 }}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

type BarTooltipProps = {
  format: (value: number) => string;
  active?: boolean;
  payload?: { payload: { name: string; value: number } }[];
};

function BarTooltip({ format, active, payload }: BarTooltipProps) {
  const bar = payload?.[0]?.payload;
  if (!active || !bar) return null;
  return (
    <div className="max-w-56 rounded-lg border border-edge bg-panel p-3 text-sm text-on-panel">
      <p className="line-clamp-2 font-semibold">{bar.name}</p>
      <p className="label-type mt-1 text-2xl text-ticket">{format(bar.value)}</p>
    </div>
  );
}

const shorten = (name: string): string => (name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH - 1).trim()}…` : name);
