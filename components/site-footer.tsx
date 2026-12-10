import Link from "next/link";
import { SAMPLES } from "@/lib/samples";

const GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/dashboard", label: "Research a product" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  { title: "Sample reports", links: SAMPLES.map(({ slug, name }) => ({ href: `/sample/${slug}`, label: name })) },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="overflow-hidden bg-panel text-on-panel">
      <div className="mx-auto max-w-[1080px] px-4 pt-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-3">
          {GROUPS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="font-bold">{title}</h2>
              <ul className="mt-2">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center text-on-panel/75 underline-offset-4 transition-colors hover:text-ticket hover:underline focus-visible:outline-ticket"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 text-sm text-on-panel/75">Estimates from public data. Check the numbers before you buy stock.</p>
        <p aria-hidden className="label-type mt-6 -mb-[0.16em] text-[clamp(4rem,21vw,13.75rem)] whitespace-nowrap text-ticket">
          MarketMind
        </p>
      </div>
    </footer>
  );
}
