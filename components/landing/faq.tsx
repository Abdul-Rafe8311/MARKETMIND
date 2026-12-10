"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const QUESTIONS = [
  {
    question: "Where do the numbers come from?",
    answer:
      "Public listings on Amazon, Walmart, eBay, Target, Etsy, Shopify and other stores, plus reviews, Reddit and TikTok. They're looked up when you ask, and reused for up to 7 days.",
  },
  {
    question: "Do you show how much competitors sell?",
    answer: "No, because stores don't publish it. We show review counts, which are a fair sign of demand.",
  },
  {
    question: "Do I need a card to start?",
    answer: "No. Sign in and your free reports are ready. Samples don't even need a sign-in.",
  },
  {
    question: "Do failed reports count?",
    answer: "No. If the research doesn't finish, you get that report back.",
  },
  {
    question: "What if I cancel?",
    answer:
      "You keep your plan until the end of the month you paid for. After that your verdicts stay, and complaints and strategy lock again.",
  },
];

export function Faq() {
  return (
    <Reveal className="mt-20 grid gap-x-14 gap-y-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <h2 className="label-type text-4xl text-balance sm:text-5xl">Before you ask</h2>
      <div className="border-t-8 border-ink">
        {QUESTIONS.map((item) => (
          <FaqItem key={item.question} {...item} />
        ))}
      </div>
    </Reveal>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-b border-line">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-lg font-bold"
        >
          {question}
          <Plus aria-hidden className={cn("size-6 shrink-0 transition-transform duration-300", open && "rotate-45")} />
        </button>
      </h3>
      {/* Opening a row has to move the ones below it, so this is the one animation that isn't transform or opacity. */}
      <div id={id} inert={!open} className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <p className={cn("max-w-[62ch] pb-5 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}>{answer}</p>
        </div>
      </div>
    </div>
  );
}
