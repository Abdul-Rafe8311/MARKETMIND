import { ExternalLink } from "lucide-react";
import type { Insights, Scan } from "@/lib/schemas/report";
import { MarketplaceChecklist } from "./marketplace-checklist";
import { Section } from "./section";

/** Where the report's facts came from. Review links are part of the paid insights. */
export function SourcesSection({ scans, insights }: { scans: Scan[]; insights?: Insights }) {
  const links = insights ? reviewLinks(insights) : [];
  return (
    <Section id="sources" title="Evidence and sources" intro="What we checked for this report, and what each place gave us.">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-edge bg-card p-5">
          <MarketplaceChecklist scans={scans} />
        </div>
        {links.length > 0 && (
          <div className="rounded-xl border border-edge bg-card p-5">
            <h3 className="text-xl font-bold">Reviews quoted</h3>
            <ul className="mt-2">
              {links.map((link) => (
                <li key={link}>
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex min-h-11 max-w-full items-center gap-2 underline underline-offset-4"
                  >
                    <span className="truncate">{describeLink(link)}</span>
                    <ExternalLink aria-hidden className="size-4 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}

function reviewLinks({ complaints, praises }: Insights): string[] {
  return [...new Set([...complaints, ...praises].flatMap(({ sourceUrl }) => (sourceUrl ? [sourceUrl] : [])))];
}

function describeLink(link: string): string {
  const { hostname, pathname } = new URL(link);
  return hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "");
}
