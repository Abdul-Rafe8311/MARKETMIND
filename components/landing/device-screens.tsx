"use client";

import { Frown, Smile } from "lucide-react";
import { useRef } from "react";
import { Logo } from "@/components/logo";
import { ScoreRing } from "@/components/report/score-ring";
import { VERDICT_TEXT } from "@/components/report/verdict-badge";
import type { Sample } from "@/lib/samples";
import type { Theme } from "@/lib/schemas/report";
import type { Verdict } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { Phone, Sheet } from "./device-frames";
import { useTurns } from "./use-turns";

// What's on these screens comes from real sample reports.

const TURN_MS = 4200;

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
