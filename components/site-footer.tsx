import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/legal";
import { SAMPLES } from "@/lib/samples";
import { Logo } from "./logo";

const GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/dashboard", label: "Research a product" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  { title: "Sample reports", links: SAMPLES.map(({ slug, name }) => ({ href: `/sample/${slug}`, label: name })) },
  {
    title: "Company",
    links: [
      { href: `mailto:${CONTACT_EMAIL}`, label: "Contact" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="tone-deep relative -mt-10 overflow-hidden rounded-t-[2.5rem] sm:-mt-14 sm:rounded-t-[4rem]">
      <div className="mx-auto max-w-[1304px] px-4 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-10 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="sm:col-span-3 lg:col-span-1">
            <div className="-ml-2">
              <Logo />
            </div>
            <p className="mt-4 max-w-[30ch] text-muted">Product research for people about to spend real money on stock.</p>
          </div>
          {GROUPS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="type-h3">{title}</h2>
              <ul className="mt-2">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted">Estimates from public data. Check the numbers before you buy stock.</p>
        <p className="text-sm text-muted">
          Warehouse photo from{" "}
          <a
            href="https://unsplash.com/s/photos/warehouse"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Unsplash
          </a>
        </p>
        <p aria-hidden className="type-display mt-8 -mb-[0.16em] bg-linear-to-b from-brand to-panel bg-clip-text text-[min(15.2vw,14rem)] whitespace-nowrap text-transparent">
          MarketMind
        </p>
      </div>
    </footer>
  );
}
