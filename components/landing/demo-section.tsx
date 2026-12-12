import { Check } from "lucide-react";
import { PLANS } from "@/lib/plans";
import { DemoVideo } from "./demo-video";

const FACTS = [`${PLANS.free.reports} free reports a month`, "Reports in about a minute", "No card needed"];

const DOTS = "radial-gradient(circle, color-mix(in oklab, var(--on-brand) 22%, transparent) 1.2px, transparent 1.6px)";

/** The product at work, under the hero. A burgundy band that fades to blush, sliding up over the hero. */
export function DemoSection() {
  return (
    <section
      id="demo"
      aria-labelledby="demo-title"
      className="relative -mt-10 scroll-mt-20 overflow-hidden rounded-[2.5rem] bg-linear-to-b from-brand via-accent to-shelf px-4 pt-16 pb-32 sm:-mt-14 sm:rounded-[4rem] sm:px-8 sm:pt-24 sm:pb-40"
    >
      <div
        aria-hidden
        className="absolute inset-0 [background-size:14px_14px] mask-[linear-gradient(to_bottom,black,transparent_80%)]"
        style={{ backgroundImage: DOTS }}
      />
      <div className="relative mx-auto max-w-[1100px] text-center text-on-brand">
        <h2 id="demo-title" className="type-h2 text-balance">
          See MarketMind in action
        </h2>
        <p className="type-lead mx-auto mt-4 max-w-[56ch] text-balance text-on-brand/85">
          From product idea to a GO or <span className="whitespace-nowrap">NO-GO</span> verdict in about a minute.
        </p>
        <ul className="mt-8 flex flex-wrap justify-center gap-2.5">
          {FACTS.map((fact) => (
            <li
              key={fact}
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-on-brand/30 bg-on-brand/10 px-4 text-sm font-semibold"
            >
              <Check aria-hidden className="size-4" strokeWidth={3} />
              {fact}
            </li>
          ))}
        </ul>
        <div className="mt-8 sm:mt-10">
          <DemoVideo />
        </div>
      </div>
    </section>
  );
}
