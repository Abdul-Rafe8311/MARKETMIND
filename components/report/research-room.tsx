"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Clapperboard, MessageSquareQuote, Package, Scale, ShoppingBag, X, type LucideIcon } from "lucide-react";
import type { AgentCard, CardId, CardState, ResearchProgress } from "@/lib/agent-progress";
import type { Scan, ScanName } from "@/lib/schemas/report";
import { cn } from "@/lib/utils";

type Agent = { name: string; job: string; Icon: LucideIcon };

const AGENTS: Record<CardId, Agent> = {
  google: { name: "Google Shopping", job: "Finds who sells it", Icon: ShoppingBag },
  amazon: { name: "Amazon", job: "Compares competitors and prices", Icon: Package },
  tiktok: { name: "TikTok", job: "Checks if people are watching", Icon: Clapperboard },
  reviews: { name: "Review Intelligence", job: "Finds what buyers complain about", Icon: MessageSquareQuote },
};

const SCAN_LABELS: Partial<Record<ScanName, string>> = { Other: "Other stores" };
const SMOOTH = { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] } as const;

type ResearchRoomProps = { progress: ResearchProgress; complete: boolean; seconds: number };

/** The show while a report runs. Every state here comes from the server, see lib/agent-progress.ts. */
export function ResearchRoom({ progress, complete, seconds }: ResearchRoomProps) {
  const share = complete ? 1 : progress.done / progress.total;
  return (
    <section className="overflow-hidden rounded-2xl border border-edge bg-linear-to-b from-hero/70 to-card p-4 sm:p-6">
      <div className="flex items-end justify-between gap-4">
        <p role="status" className="label-type text-3xl text-balance sm:text-4xl">
          {headline(progress, complete)}
        </p>
        <p className="label-type shrink-0 text-3xl tabular-nums sm:text-4xl">{Math.round(share * 100)}%</p>
      </div>
      <Bar share={share} className="mt-4 h-2.5" label="Research progress" />
      <p className="mt-3 flex justify-between gap-4 text-sm text-ink/80">
        <span>Usually takes about a minute. You can leave and come back.</span>
        <span aria-hidden className="tabular-nums">
          {formatClock(seconds)}
        </span>
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {progress.cards.map((card, index) => (
          <Card key={card.id} card={card} index={index} />
        ))}
      </ul>
      <Feeds cards={progress.cards} />
      <VerdictStage status={progress.verdict} complete={complete} />
    </section>
  );
}

function headline({ cards, verdict }: ResearchProgress, complete: boolean): string {
  if (complete) return "Your verdict is in";
  if (verdict === "running") return "Deciding the verdict";
  const working = cards.filter(({ state }) => state === "working");
  if (working.length > 1) return `${working.length} agents are on it`;
  return working.length === 1 ? `${AGENTS[working[0].id].name} is on it` : "Getting your agents ready";
}

const CARD_STYLES: Record<CardState, string> = {
  waiting: "border-edge bg-card",
  working: "border-ticket bg-card",
  done: "border-ticket/50 bg-ticket/15",
  failed: "border-nogo/50 bg-card",
};

function Card({ card, index }: { card: AgentCard; index: number }) {
  const { id, state, message, scans, done, total } = card;
  const { name, job, Icon } = AGENTS[id];
  return (
    <m.li
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SMOOTH, delay: index * 0.1 }}
      className={cn("relative flex flex-col rounded-xl border p-4 transition-colors duration-500", CARD_STYLES[state])}
    >
      {state === "working" && (
        <span aria-hidden className="pointer-events-none absolute -inset-px animate-pulse rounded-xl shadow-[0_0_28px] shadow-ticket/60 motion-reduce:animate-none" />
      )}
      <div className="flex items-center justify-between">
        <span className={cn("grid size-11 place-items-center rounded-lg transition-colors duration-500", state === "waiting" ? "bg-line text-muted" : "bg-ticket text-on-ticket")}>
          <Icon aria-hidden className="size-6" />
        </span>
        <StateMark state={state} />
      </div>
      <h2 className="mt-3 font-bold">{name}</h2>
      <p className="text-sm text-muted">{job}</p>
      <AnimatePresence mode="wait" initial={false}>
        <m.p
          key={message}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="mt-3 min-h-10 text-sm leading-snug font-semibold"
        >
          {message}
        </m.p>
      </AnimatePresence>
      {scans.length > 1 && (
        <ul className="mt-1 mb-3 flex flex-wrap gap-1.5">
          {scans.map((scan) => (
            <Source key={scan.name} scan={scan} />
          ))}
        </ul>
      )}
      <div className="mt-auto pt-2">
        <Bar share={done / total} busy={state === "working"} label={`${name} progress`} className="h-1.5" />
      </div>
    </m.li>
  );
}

const MARKS: Record<CardState, { label: string; style: string }> = {
  waiting: { label: "Waiting", style: "border-2 border-edge" },
  working: { label: "Working", style: "border-2 border-ticket" },
  done: { label: "Done", style: "bg-ticket text-on-ticket" },
  failed: { label: "No answer", style: "bg-nogo-fill text-on-nogo" },
};

function StateMark({ state }: { state: CardState }) {
  const { label, style } = MARKS[state];
  return (
    <m.span
      key={state}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 18 }}
      className={cn("grid size-7 place-items-center rounded-full", style)}
    >
      <span className="sr-only">{label}</span>
      {state === "done" && <Check aria-hidden className="size-4" strokeWidth={3.5} />}
      {state === "failed" && <X aria-hidden className="size-4" strokeWidth={3.5} />}
      {state === "working" && <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-ticket" />}
    </m.span>
  );
}

function Source({ scan: { name, status, count } }: { scan: Scan }) {
  const answer = { scanning: "", found: ` ${count}`, empty: " 0", failed: ", no answer", unavailable: ", unavailable" }[status];
  return (
    <li
      key={status}
      className={cn(
        "rounded-md px-2 py-0.5 text-xs font-semibold",
        status === "scanning" && "animate-pulse bg-line text-ink",
        status === "found" && "animate-pop bg-ticket text-on-ticket",
        ["empty", "failed", "unavailable"].includes(status) && "animate-pop bg-line text-muted",
      )}
    >
      {SCAN_LABELS[name] ?? name}
      {answer}
    </li>
  );
}

type BarProps = { share: number; label: string; busy?: boolean; className?: string };

function Bar({ share, label, busy = false, className }: BarProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      className={cn("relative overflow-hidden rounded-full bg-line", className)}
    >
      <m.div initial={{ scaleX: 0 }} animate={{ scaleX: share }} transition={SMOOTH} className="h-full origin-left rounded-full bg-ticket" />
      {busy && <span aria-hidden className="absolute inset-y-0 left-0 w-full animate-scan bg-linear-to-r from-transparent via-ink/50 to-transparent bg-[length:40%_100%] bg-no-repeat" />}
    </div>
  );
}

/** Four lines into the verdict, each filling as its agent finishes. */
function Feeds({ cards }: { cards: AgentCard[] }) {
  return (
    <div aria-hidden className="hidden grid-cols-4 gap-3 lg:grid">
      {cards.map(({ id, state }) => (
        <span key={id} className="mx-auto h-8 w-0.5 bg-line">
          <m.span
            initial={false}
            animate={{ scaleY: state === "done" || state === "failed" ? 1 : 0 }}
            transition={SMOOTH}
            className={cn("block h-full origin-top", state === "failed" ? "bg-nogo" : "bg-ticket")}
          />
        </span>
      ))}
    </div>
  );
}

function VerdictStage({ status, complete }: { status: ResearchProgress["verdict"]; complete: boolean }) {
  const message = complete
    ? "Opening your report"
    : status === "running"
      ? "Weighing up everything the agents found"
      : "Decided once all four agents report back";
  const Icon = complete ? Check : Scale;
  return (
    <div
      className={cn(
        "relative mt-3 flex items-center gap-4 overflow-hidden rounded-xl border p-4 transition-colors duration-500 lg:mt-0",
        status === "pending" && !complete ? "border-edge bg-card" : "border-ticket bg-card",
        complete && "text-on-ticket",
      )}
    >
      <m.span
        aria-hidden
        initial={false}
        animate={{ scaleX: complete ? 1 : 0 }}
        transition={SMOOTH}
        className="absolute inset-0 origin-left bg-ticket"
      />
      <m.span
        key={String(complete)}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 16 }}
        className={cn("relative grid size-11 shrink-0 place-items-center rounded-lg", complete ? "bg-on-ticket text-ticket" : status === "running" ? "animate-pulse bg-ticket text-on-ticket" : "bg-line text-muted")}
      >
        <Icon aria-hidden className="size-6" strokeWidth={complete ? 3.5 : 2} />
      </m.span>
      <p className="relative">
        <span className="block font-bold">The verdict</span>
        <span className="text-sm">{message}</span>
      </p>
    </div>
  );
}

function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
