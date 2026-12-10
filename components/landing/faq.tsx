"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const QUESTIONS = [
  {
    question: "How does MarketMind work?",
    answer:
      "Type a product or paste a link. Four AI agents look it up, and about a minute later you get a verdict, a score and the evidence behind them.",
  },
  {
    question: "Which marketplaces does it analyze?",
    answer:
      "Amazon, TikTok, Shopify stores, and the shops on Google Shopping, such as Walmart, eBay, Target and Etsy. It also reads public reviews, including Reddit.",
  },
  {
    question: "How accurate are the reports?",
    answer:
      "Prices and review counts are looked up when you ask and reused for up to 7 days. We don't see every store, and sales numbers aren't public, so review counts stand in for demand. Treat the verdict as strong advice, and check the numbers before you buy stock.",
  },
  {
    question: "Is MarketMind suitable for beginners?",
    answer: "Yes. Reports are in plain words, with no jargon to learn. If you can name a product, you can use it.",
  },
  {
    question: "What is included in the free plan?",
    answer: `${PLANS.free.reports} reports every month, with the verdict, score, competitors and prices. Complaints and strategy unlock with Pro. You don't need a card, and a report that fails isn't counted.`,
  },
  {
    question: "Can I cancel my subscription?",
    answer:
      "Any time. You keep your plan until the end of the month you paid for. After that your verdicts stay, and complaints and strategy lock again.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="mt-20 scroll-mt-24 sm:mt-32">
      <Reveal className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <h2 className="display-type text-[clamp(2.5rem,5vw,4.25rem)] text-balance lg:sticky lg:top-28 lg:self-start">Questions, answered</h2>
        <div className="space-y-3">
          {QUESTIONS.map((item) => (
            <FaqItem key={item.question} {...item} />
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cn("rounded-2xl border px-5 transition-colors duration-300 sm:px-7", open ? "border-ticket bg-hero/60" : "border-line bg-card hover:border-edge")}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-lg font-semibold sm:text-xl"
        >
          {question}
          <Plus aria-hidden className={cn("size-6 shrink-0 transition-transform duration-300", open && "rotate-45")} />
        </button>
      </h3>
      {/* Opening a row has to move the ones below it, so this is the one animation that isn't transform or opacity. */}
      <div id={id} inert={!open} className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <p className={cn("max-w-[62ch] pb-6 text-lg leading-relaxed text-ink/85 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}>{answer}</p>
        </div>
      </div>
    </div>
  );
}
