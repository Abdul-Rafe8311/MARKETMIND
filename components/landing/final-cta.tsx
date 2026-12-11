import Link from "next/link";

export function FinalCta() {
  return (
    <section className="px-4 pb-20 sm:px-8 sm:pb-32">
      <div className="mx-auto max-w-[1240px] rounded-[2rem] bg-ticket px-6 py-16 text-on-ticket sm:px-14 sm:py-28">
        <h2 className="display-type max-w-[13ch] text-[clamp(2.5rem,6.2vw,5.5rem)] text-balance">Your next winning product starts with better research.</h2>
        <p className="mt-6 max-w-[44ch] text-lg sm:text-xl">Stop guessing. Start researching. Make smarter product decisions with MarketMind.</p>
        <Link
          href="/dashboard"
          className="mt-10 inline-flex min-h-15 items-center rounded-2xl bg-ink px-5 font-semibold whitespace-nowrap text-paper transition duration-200 hover:bg-ink/85 active:scale-[0.98] sm:px-8 sm:text-lg"
        >
          Analyze Your First Product
        </Link>
      </div>
    </section>
  );
}
