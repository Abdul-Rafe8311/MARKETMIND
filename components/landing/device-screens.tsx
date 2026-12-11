"use client";

import { Bookmark, ChartNoAxesColumn, Frown, LayoutDashboard, Smile, Star, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import { Logo } from "@/components/logo";
import { ScoreRing } from "@/components/report/score-ring";
import { VERDICT_TEXT } from "@/components/report/verdict-badge";
import type { Sample } from "@/lib/samples";
import type { Competitor, Theme } from "@/lib/schemas/report";
import type { Verdict } from "@/lib/supabase/types";
import { cn, formatCompact, formatCount, formatPrice } from "@/lib/utils";
import { Laptop, Phone, Sheet } from "./device-frames";
import { useTurns } from "./use-turns";

// What's on these screens comes from real sample reports.

const TURN_MS = 4200;

const MENU: LucideIcon[] = [LayoutDashboard, Bookmark, ChartNoAxesColumn];

export function ReportLaptop({ sample: { name, report } }: { sample: Sample }) {
  const { verdict, score, result } = report;
  const { market, competitors, reason } = result;
  const facts = [
    ["Listings", formatCount(market.competitorCount)],
    ["Typical price", formatPrice(market.medianPrice)],
    ["Reviews", formatCompact(market.reviewVolume)],
  ];
  return (
    <Laptop>
      <div aria-hidden className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[3.75rem_minmax(0,1fr)]">
        <div className="hidden flex-col items-center gap-2 border-r border-line bg-shelf py-4 sm:flex">
          {MENU.map((Icon, index) => (
            <span key={index} className={cn("grid size-10 place-items-center rounded-full", index === 0 ? "bg-brand text-on-brand" : "text-muted")}>
              <Icon className="size-5" />
            </span>
          ))}
        </div>
        <div className="p-4 sm:p-6">
          <p className="type-display text-2xl sm:text-3xl">{name}</p>
          <div className="mt-3 flex items-center justify-between gap-4 rounded-3xl border border-line p-4 sm:p-5">
            <div>
              <p className={cn("type-display text-5xl sm:text-6xl", VERDICT_TEXT[verdict])}>{verdict}</p>
              <p className="mt-2 line-clamp-3 max-w-[40ch] text-xs leading-snug sm:text-sm">{reason}</p>
            </div>
            <ScoreRing score={score} className={cn("size-20 sm:size-24", VERDICT_TEXT[verdict])} />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
            {facts.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-line p-2.5 sm:p-3">
                <p className="text-xs text-muted">{label}</p>
                <p className="type-display mt-1 text-xl sm:text-2xl">{value}</p>
              </div>
            ))}
          </div>
          <PriceRows competitors={competitors.slice(0, 4)} className="mt-4" />
        </div>
      </div>
    </Laptop>
  );
}

export function VoicePhone({ sample: { name, report } }: { sample: Sample }) {
  const ref = useRef<HTMLDivElement>(null);
  const { complaints, praises } = report.insights;
  const pages = [
    { title: "What they complain about", Icon: Frown, themes: complaints.slice(0, 4), tone: "text-nogo" },
    { title: "What they like", Icon: Smile, themes: praises.slice(0, 4), tone: "text-go" },
  ];
  const [active] = useTurns(ref, pages.length, TURN_MS);
  const { title, Icon, themes, tone } = pages[active];
  return (
    <div ref={ref} aria-hidden>
      <Phone>
        <span className="self-start [zoom:0.7]">
          <Logo />
        </span>
        <p className="type-display mt-4 text-3xl">{name}</p>
        <div key={title} className="mt-4 flex-1 animate-appear">
          <p className={cn("flex items-center gap-2 font-bold", tone)}>
            <Icon className="size-5" />
            {title}
          </p>
          <ul className="mt-3 space-y-2.5">
            {themes.map((theme) => (
              <ThemeRow key={theme.theme} theme={theme} />
            ))}
          </ul>
        </div>
        <div className="flex justify-center gap-2">
          {pages.map((page, index) => (
            <span key={page.title} className={cn("h-1.5 rounded-full transition-all duration-500", index === active ? "w-6 bg-brand" : "w-1.5 bg-line")} />
          ))}
        </div>
      </Phone>
    </div>
  );
}

function ThemeRow({ theme: { theme, detail } }: { theme: Theme }) {
  return (
    <li className="rounded-2xl border border-line p-3">
      <p className="text-sm font-semibold first-letter:uppercase">{theme}</p>
      <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted">{detail}</p>
    </li>
  );
}

export function RivalSheet({ sample: { name, report } }: { sample: Sample }) {
  const { market, competitors } = report.result;
  return (
    <Sheet>
      <div aria-hidden>
        <div className="flex items-end justify-between gap-4">
          <p className="type-display text-2xl sm:text-3xl">{name}</p>
          <p className="text-sm text-muted">{formatCount(market.competitorCount)} listings</p>
        </div>
        <PriceRows competitors={competitors.slice(0, 6)} className="mt-5" />
      </div>
    </Sheet>
  );
}

/** The price to launch at, for floating in front of the rivals'. */
export function PriceTag({ price, typical }: { price: number; typical: number }) {
  return (
    <div aria-hidden className="tone-brand rounded-3xl p-5 pr-9 shadow-lift">
      <p className="text-sm">Sell yours at</p>
      <p className="type-display mt-1 text-5xl">{formatPrice(price)}</p>
      <p className="mt-2 text-sm">Typical price {formatPrice(typical)}</p>
    </div>
  );
}

function PriceRows({ competitors, className }: { competitors: Competitor[]; className?: string }) {
  const highest = Math.max(...competitors.map(({ price }) => price));
  return (
    <ul className={cn("space-y-3", className)}>
      {competitors.map(({ name, store, price, rating }) => (
        <li key={name}>
          <p className="flex items-baseline justify-between gap-4 text-sm">
            <span className="truncate font-semibold">{name}</span>
            <span className="type-display shrink-0 text-lg">{formatPrice(price)}</span>
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-brand" style={{ width: `${(price / highest) * 100}%` }} />
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted">
            {store}
            {rating !== null && (
              <>
                <Star className="ml-2 size-3 fill-current" />
                {rating.toFixed(1)}
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

type VerdictPhoneProps = { verdict: Verdict; score: number; name: string; reason: string };

export function VerdictPhone({ verdict, score, name, reason }: VerdictPhoneProps) {
  return (
    <div aria-hidden>
      <Phone>
        <span className="self-start [zoom:0.7]">
          <Logo />
        </span>
        <p className="mt-4 text-center font-semibold">{name}</p>
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl border border-line p-5 text-center">
          <ScoreRing score={score} className={cn("size-36", VERDICT_TEXT[verdict])} />
          <p className={cn("type-display text-8xl", VERDICT_TEXT[verdict])}>{verdict}</p>
          <p className="line-clamp-5 text-sm leading-snug">{reason}</p>
        </div>
        <p className="mt-4 rounded-full bg-brand py-3 text-center text-sm font-semibold text-on-brand">View full report</p>
      </Phone>
    </div>
  );
}

export function VerdictSheet({ verdict, title, text }: { verdict: Verdict; title: string; text: string }) {
  return (
    <Sheet className="p-4 sm:p-5">
      <div aria-hidden>
        <p className={cn("type-display text-4xl sm:text-5xl", VERDICT_TEXT[verdict])}>{verdict}</p>
        <p className="mt-2 text-sm font-semibold sm:text-base">{title}</p>
        <p className="mt-0.5 text-xs text-muted sm:text-sm">{text}</p>
      </div>
    </Sheet>
  );
}
