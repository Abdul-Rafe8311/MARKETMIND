import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ProductDither } from "./product-dither";

const BENEFITS = ["A clear GO, RISKY or NO-GO", "Every rival's price in about a minute", `${PLANS.free.reports} free reports a month, no card`];

/** Pitch on the left, form on the right. In a narrow space, the form with the picture as a strip above it. */
export function LoginLayout({ subtitle, className, children }: { subtitle: string; className?: string; children: ReactNode }) {
  return (
    <div className="@container">
      <main className={cn("grid min-h-dvh grid-rows-[auto_1fr] @4xl:grid-cols-2 @4xl:grid-rows-1", className)}>
        <aside className="relative h-36 overflow-hidden bg-panel text-on-panel @4xl:h-auto">
          <ProductDither className="absolute inset-0 @4xl:bottom-1/4" />
          <div className="absolute inset-x-0 bottom-0 hidden bg-linear-to-t from-panel from-65% to-transparent px-10 pt-40 pb-12 @4xl:block">
            <p className="label-type max-w-[14ch] text-5xl text-balance @5xl:text-6xl">Know if it&apos;ll sell before you stock it</p>
            <ul className="mt-6 space-y-2.5 text-lg">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3">
                  <Check aria-hidden className="size-5 shrink-0 text-ticket" strokeWidth={3} />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <div className="mx-auto flex w-full max-w-[26rem] flex-col px-4 py-8 @4xl:justify-center">
          <Logo />
          <h1 className="label-type mt-8 text-5xl text-balance">Welcome to MarketMind</h1>
          <p className="mt-3 text-muted">{subtitle}</p>
          {children}
          <p className="mt-8 text-sm text-muted">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-ink underline underline-offset-4">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-ink underline underline-offset-4">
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
    <p role="alert" className="mt-6 border-l-4 border-nogo bg-shelf p-3 font-semibold">
      {children}
    </p>
  );
}
