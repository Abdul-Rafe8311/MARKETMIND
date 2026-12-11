import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ProductDither } from "./product-dither";

const BENEFITS = ["A clear GO, RISKY or NO-GO", "Rivals' prices in about a minute", `${PLANS.free.reports} free reports a month, no card`];

/** Pitch on the left, form on the right. In a narrow space, the form with the picture as a strip above it. */
export function LoginLayout({ subtitle, className, children }: { subtitle: string; className?: string; children: ReactNode }) {
  return (
    <div className="@container">
      <main className={cn("grid min-h-dvh grid-rows-[auto_1fr] @4xl:grid-cols-2 @4xl:grid-rows-1", className)}>
        <aside className="relative isolate h-36 overflow-hidden bg-[#1a0a10] text-white @4xl:h-auto">
          <ProductDither className="absolute inset-0" />
          {/* Dots over the whole panel, in the cup's own dot size. "lighten" keeps the cup as it is and fills the dark gaps. */}
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(#5c0f24_1.3px,transparent_1.8px)] [background-size:6px_6px] mix-blend-lighten" />
          {/* Denser and brighter near the cup, thinning out toward the edges and the bottom. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(#7a1f3d_1.3px,transparent_1.8px)] [background-position:3px_3px] [background-size:6px_6px] mix-blend-lighten [mask-image:radial-gradient(ellipse_65%_58%_at_50%_42%,black,transparent)]"
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 hidden h-[45%] bg-linear-to-t from-[#1a0a10]/85 via-[#1a0a10]/50 to-transparent @4xl:block" />
          <Link
            href="/"
            className="absolute top-4 left-4 z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a0a10]/70 pr-4 pl-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-[#1a0a10] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back
          </Link>
          <div className="absolute inset-x-0 bottom-0 hidden px-10 pb-12 @4xl:block">
            <p className="type-display max-w-[14ch] text-5xl leading-[0.95] text-balance normal-case @5xl:text-[4rem]">
              Know if it&apos;ll sell before you stock it
            </p>
            <ul className="mt-6 space-y-2.5 text-lg">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3">
                  <Check aria-hidden className="size-5 shrink-0 text-[#f7bdc9]" strokeWidth={3} />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <div className="mx-auto flex w-full max-w-[30rem] flex-col px-4 py-8 @4xl:justify-center">
          <h1 className="type-display text-5xl normal-case @4xl:text-[3.5rem]">
            <span className="block">Welcome to</span>
            <span className="block">MarketMind</span>
          </h1>
          <p className="type-lead mt-3 text-muted">{subtitle}</p>
          {children}
          <p className="mt-8 text-sm text-muted">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-brand underline underline-offset-4">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-brand underline underline-offset-4">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
