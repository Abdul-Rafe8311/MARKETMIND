import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Section, SectionHeader } from "@/components/ui/section";
import type { Insights, Scan } from "@/lib/schemas/report";
import { MarketplaceChecklist } from "./marketplace-checklist";
import { Notes } from "./notes";

/** Where the report's facts came from. Review links are part of the paid insights. */
export function SourcesSection({ scans, insights, notes }: { scans: Scan[]; insights?: Insights; notes: string[] }) {
  const links = insights ? reviewLinks(insights) : [];
  return (
    <Section id="sources">
      <SectionHeader title="Evidence and sources" intro="What we checked for this report, and what each place gave us." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <MarketplaceChecklist scans={scans} />
        </Card>
        {links.length > 0 && (
          <Card title="Reviews quoted">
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
          </Card>
        )}
      </div>
      <Notes notes={notes} />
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
