import { ask } from "@/lib/ai";
import { voiceAnswerSchema, type ReviewsOutput, type ThemeAnswer } from "@/lib/schemas/agents";
import type { Theme } from "@/lib/schemas/report";
import { valueOr } from "@/lib/settled";
import { searchWeb } from "@/lib/tavily";
import { webQueries } from "./queries";

const MAX_THEMES = 5;
const MAX_PAGES = 6;
// However many searches a plan runs, the model reads no more than this, to stay inside Groq's per-minute limit.
const MAX_SOURCES = 20;
// About 3,000 tokens across both searches, to stay inside Groq's per-minute limit.
const MAX_SOURCE_CHARS = 1000;

type Source = { text: string; url: string | null };

/** Reads what customers say and groups it into complaints and praises. */
export async function runReviews(product: string, searches: number, onPages: (count: number) => void = () => {}): Promise<ReviewsOutput> {
  const { reddit, reviews } = webQueries(product, searches);
  const found = await Promise.allSettled([
    ...reddit.map((query) => searchWeb({ purpose: "reddit", query, maxResults: MAX_PAGES, includeDomains: ["reddit.com"] })),
    ...reviews.map((query) => searchWeb({ purpose: "reviews", query, maxResults: MAX_PAGES, excludeDomains: ["reddit.com"] })),
  ]);

  const pages = found.flatMap(valueOr);
  const sources = pages
    .filter((page, index) => pages.findIndex(({ url }) => url === page.url) === index)
    .slice(0, MAX_SOURCES)
    .map((page): Source => ({ text: page.content.slice(0, MAX_SOURCE_CHARS), url: page.url }));
  onPages(sources.length);
  if (sources.length === 0) {
    return { complaints: [], praises: [], notes: ["Not enough public reviews to summarise."] };
  }

  const answer = await ask({
    name: "voice",
    model: "smart",
    schema: voiceAnswerSchema,
    task: `Summarise what customers complain about and praise in "${product}". Use only what the numbered sources say. Copy quotes word for word. Return fewer themes rather than inventing any.`,
    data: sources.map((source, index) => `[${index}] ${source.text}`).join("\n\n"),
  });

  return {
    complaints: answer.complaints.slice(0, MAX_THEMES).map((theme) => groundTheme(theme, sources)),
    praises: answer.praises.slice(0, MAX_THEMES).map((theme) => groundTheme(theme, sources)),
    notes: [],
  };
}

/** Keeps a quote only if it really appears in the source it was credited to. */
export function groundTheme({ theme, detail, quote, sourceId }: ThemeAnswer, sources: Source[]): Theme {
  const source = sources[sourceId];
  const isReal = quote.trim().length > 0 && source !== undefined && normalise(source.text).includes(normalise(quote));
  const url = source?.url && /^https?:\/\//.test(source.url) ? source.url : null;
  return { theme, detail, quote: isReal ? quote.trim() : null, sourceUrl: isReal ? url : null };
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
