import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ProductDither } from "./product-dither";

const BENEFITS = ["A clear GO, RISKY or NO-GO", "Rivals' prices in about a minute", `${PLANS.free.reports} free reports a month, no card`];

/** Pitch on the left, form on the right. In a narrow space, the form with the picture as a strip above it. */
export function LoginLayout({ subtitle, className, children }: { subtitle: string; className?: string; children: ReactNode }) {
  return (
    // Fixed over the page, so the navbar and footer stay out of this full-screen split.
    <div className="tone-light @container fixed inset-0 z-50 overflow-y-auto">
      <main className={cn("grid min-h-dvh grid-rows-[auto_1fr] @4xl:grid-cols-2 @4xl:grid-rows-1", className)}>
        <aside className="relative h-36 overflow-hidden bg-[#1a0a10] text-white @4xl:h-auto">
          <ProductDither className="absolute inset-x-0 top-0 h-full @4xl:h-[76%]" />
          <div aria-hidden className="absolute inset-x-0 top-[46%] hidden h-[30%] bg-linear-to-t from-[#1a0a10] to-transparent @4xl:block" />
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
          <div className="-ml-2">
            <Logo />
          </div>
          <h1 className="type-h1 mt-8">Welcome to MarketMind</h1>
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

export function LoginDivider() {
  return (
    <p className="flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
  );
}

/** Something went wrong, said where people will see it. */
export function LoginError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-6 rounded-2xl bg-nogo/10 p-4 font-semibold text-nogo">
      {children}
    </p>
  );
}
