import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="label-type inline-flex min-h-11 items-center text-2xl">
      <span className="ticket-shape bg-ticket text-on-ticket py-1.5 pr-5 pl-2.5">MarketMind</span>
    </Link>
  );
}
