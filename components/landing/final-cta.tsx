import Link from "next/link";
import { ProductDither } from "@/components/login/product-dither";
import { Reveal } from "./reveal";

export function FinalCta() {
  return (
    <section className="px-4 pb-20 sm:px-8 sm:pb-32">
      <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] bg-ticket text-on-ticket">
        {/* Navy dots on the same blue, so the picture melts into the panel. */}
        <ProductDither className="absolute inset-y-0 right-0 hidden w-[46%] mask-[linear-gradient(to_right,transparent,black_60%)] [--panel:var(--hero)] lg:block" />
        <Reveal className="relative px-6 py-16 sm:px-14 sm:py-28">
          <h2 className="display-type max-w-[13ch] text-[clamp(2.5rem,6.2vw,5.5rem)] text-balance">Your next winning product starts with better research.</h2>
          <p className="mt-6 max-w-[44ch] text-lg sm:text-xl">Stop guessing. Start researching. Make smarter product decisions with MarketMind.</p>
          <Link
            href="/dashboard"
            className="mt-10 inline-flex min-h-15 items-center rounded-2xl bg-ink px-5 font-semibold whitespace-nowrap sm:px-8 sm:text-lg text-paper transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-8px] hover:shadow-paper/60 active:scale-[0.98]"
          >
            Analyze Your First Product
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
