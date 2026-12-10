"use client";

import * as m from "framer-motion/m";
import type { ReactNode } from "react";
import type { CardId } from "@/lib/agent-progress";
import { EXAMPLE } from "@/lib/example-report";
import { cn, formatPrice } from "@/lib/utils";
import { AGENT_NAMES } from "./agents";
import { Reveal } from "./reveal";
import { Section, SectionHeading } from "./section";
import { SourceMark } from "./source-mark";

const EASE = [0.2, 0.8, 0.2, 1] as const;
const ONCE = { once: true, amount: 0.5 };

export function AgentCards() {
  return (
    <Section id="agents" className="bg-linear-to-b from-paper via-shelf to-paper">
      <SectionHeading title="Meet the four agents on your case">
        Each one knows a single place well. Together they see what you&apos;d miss.
      </SectionHeading>
      <div className="grid gap-5 lg:grid-cols-12">
        <AgentCard id="google" text="Find competing listings and compare market prices." className="lg:col-span-7">
          <PriceList />
        </AgentCard>
        <AgentCard id="amazon" text="Analyze competing products and positioning." className="lg:col-span-5">
          <Positioning />
        </AgentCard>
        <AgentCard id="tiktok" text="Identify product trends and social popularity." className="lg:col-span-5">
          <TrendLine />
        </AgentCard>
        <AgentCard id="reviews" text="Discover customer complaints and unmet needs." className="lg:col-span-7">
          <Complaints />
        </AgentCard>
      </div>
      <p className="mt-5 text-sm text-muted">Pictures show example data.</p>
    </Section>
  );
}

type AgentCardProps = { id: CardId; text: string; className: string; children: ReactNode };

function AgentCard({ id, text, className, children }: AgentCardProps) {
  return (
    <Reveal className={className}>
      <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-edge bg-panel transition-[border-color,box-shadow] duration-300 hover:border-ticket hover:shadow-[0_0_80px_-20px] hover:shadow-ticket/70">
        <div aria-hidden className="relative grid h-64 items-center overflow-hidden bg-radial-[ellipse_at_bottom] from-hero to-panel px-6 sm:h-72 sm:px-10">
          {children}
        </div>
        <div className="flex items-start gap-4 p-6 sm:p-8">
          <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-line transition-colors duration-300 group-hover:bg-ticket">
            <SourceMark id={id} className="size-6" />
          </span>
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">{AGENT_NAMES[id]}</h3>
            <p className="mt-1 text-lg text-muted">{text}</p>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** Prices on one line, so a gap in the market is a gap you can see. */
function PriceList() {
  const low = 13;
  const range = 31;
  const place = (price: number) => `${((price - low) / range) * 100}%`;
  return (
    <div className="relative h-44">
      <div className="absolute inset-x-0 bottom-6 h-1 rounded-full bg-edge" />
      {EXAMPLE.competitors.toSorted((a, b) => a.price - b.price).map(({ name, price }, index) => (
        <m.div
          key={name}
          data-motion
          initial={{ opacity: 0, y: -40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={ONCE}
          transition={{ duration: 0.6, delay: index * 0.09, ease: EASE }}
          className={cn("absolute bottom-7 flex -translate-x-1/2 flex-col items-center", index % 2 ? "h-20" : "h-32")}
          style={{ left: place(price), x: "-50%" }}
        >
          <span className="rounded-lg border border-edge bg-paper px-1.5 py-1.5 text-xs sm:px-2.5 sm:text-sm font-semibold tabular-nums">{formatPrice(price)}</span>
          <span className="w-px flex-1 bg-edge" />
        </m.div>
      ))}
      <div className="absolute bottom-0 h-13 w-0.5 bg-ticket shadow-[0_0_16px] shadow-ticket" style={{ left: place(EXAMPLE.suggestedPrice) }} />
      <span className="absolute -bottom-5 -translate-x-1/2 text-sm font-semibold whitespace-nowrap text-glow" style={{ left: place(EXAMPLE.suggestedPrice) }}>
        Your gap
      </span>
    </div>
  );
}

/** Rating against price: up is better loved, right is dearer. */
function Positioning() {
  return (
    <div className="relative h-48 border-b border-l border-edge">
      <span className="absolute top-0 left-3 text-sm text-muted">Better rated</span>
      <span className="absolute right-0 bottom-2 text-sm text-muted">Costs more</span>
      {EXAMPLE.competitors.map(({ name, price, rating, reviews }, index) => {
        const size = 16 + reviews / 130;
        return (
          <m.span
            key={name}
            data-motion
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={ONCE}
            transition={{ type: "spring", stiffness: 160, damping: 16, delay: index * 0.08 }}
            className="absolute rounded-full border border-glow/60 bg-ticket/50"
            style={{ width: size, height: size, left: `${((price - 17) / 28) * 100}%`, bottom: `${((rating - 3.75) / 1.25) * 100}%` }}
          />
        );
      })}
    </div>
  );
}

const TREND = "M0 150 C50 146 70 128 110 132 S170 108 210 112 S270 60 310 66 S370 22 420 14";

function TrendLine() {
  return (
    <div>
      <p className="display-type text-5xl">1.2M</p>
      <p className="text-muted">views on the top videos</p>
      <svg viewBox="0 0 420 160" fill="none" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full">
        <m.path
          d={`${TREND} V160 H0Z`}
          className="fill-ticket/25"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={ONCE}
          transition={{ duration: 0.8, delay: 0.9 }}
        />
        <m.path
          d={TREND}
          className="stroke-glow"
          strokeWidth={3}
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={ONCE}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        />
      </svg>
    </div>
  );
}

function Complaints() {
  return (
    <ul className="space-y-3">
      {EXAMPLE.complaints.map(({ theme, quote }, index) => (
        <m.li
          key={theme}
          data-motion
          initial={{ opacity: 0, x: -32 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={ONCE}
          transition={{ duration: 0.6, delay: index * 0.16, ease: EASE }}
          className={cn("w-fit rounded-2xl rounded-bl-sm border border-edge bg-paper px-4 py-3", index === 1 && "ml-[8%] sm:ml-[38%]", index === 2 && "sm:ml-[14%]")}
        >
          <span className="font-semibold sm:text-lg">{theme}</span>
          <span className="block text-sm text-muted">&ldquo;{quote}&rdquo;</span>
        </m.li>
      ))}
    </ul>
  );
}
