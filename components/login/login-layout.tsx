import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ProductDither } from "./product-dither";

const BENEFITS = ["A clear GO, RISKY or NO-GO", "Rivals' prices in about a minute", `${PLANS.free.reports} free reports a month, no card`];

/** Pitch on the left, form on the right. In a narrow space, the form with the picture as a strip above it. */
export function LoginLayout({ subtitle, className, children }: { subtitle: string; className?: string; children: ReactNode }) {
  return (
    // Fixed over the page, so the footer stays out of this full-screen split. The navbar floats over both halves.
    <div className="tone-light @container fixed inset-0 z-50 overflow-y-auto">
      <div className="absolute inset-x-0 top-3 z-10">
        <SiteHeader />
      </div>
      <main className={cn("grid min-h-dvh grid-rows-[auto_1fr] @4xl:grid-cols-2 @4xl:grid-rows-1", className)}>
        <aside className="relative flex h-60 flex-col overflow-hidden bg-[#1a0a10] text-white @4xl:h-auto">
          {/* The picture sits between the navbar and the headline, so the whole bottle shows. */}
          <ProductDither className="mt-[84px] min-h-0 flex-1 @4xl:mt-[110px]" />
          <div className="relative hidden px-10 pb-12 @4xl:block">
            <div aria-hidden className="absolute inset-x-0 -top-16 h-16 bg-linear-to-t from-[#1a0a10] to-transparent" />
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
        <div className="mx-auto flex w-full max-w-[30rem] flex-col px-4 pt-8 pb-8 @4xl:justify-center @4xl:pt-[120px]">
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
