import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="type-display inline-flex min-h-11 items-center rounded-full px-2 text-xl text-brand sm:text-2xl">
      MarketMind
    </Link>
  );
}
