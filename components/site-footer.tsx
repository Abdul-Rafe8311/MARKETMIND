import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/legal";
import { SAMPLES } from "@/lib/samples";
import { Logo } from "./logo";
import { StoreBadge } from "./store-badge";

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

const WORDMARK_WIDTH = 1000;
const WORDMARK_FONT_SIZE = 175;
const WORDMARK_BASELINE = 124;
const WORDMARK_HEIGHT = 128;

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
            <div className="mt-8">
              <h2 className="type-h3">Mobile apps</h2>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <StoreBadge src="/brand/store-app.png" alt="App Store, coming soon" />
                <StoreBadge src="/brand/store-play.png" alt="Google Play, coming soon" />
              </div>
            </div>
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
        <Wordmark />
      </div>
    </footer>
  );
}

/** The brand name across the full width of the footer, fading out toward the bottom. Scales with the width, so the last letter is never cut. */
function Wordmark() {
  return (
    <svg viewBox={`0 0 ${WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`} aria-hidden className="mt-8 block h-auto w-full">
      <defs>
        <linearGradient id="footer-wordmark-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <text
        x="0"
        y={WORDMARK_BASELINE}
        textLength={WORDMARK_WIDTH}
        lengthAdjust="spacingAndGlyphs"
        fill="url(#footer-wordmark-fade)"
        fontSize={WORDMARK_FONT_SIZE}
        className="type-display"
      >
        MARKETMIND
      </text>
    </svg>
  );
}
