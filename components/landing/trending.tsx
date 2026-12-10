import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { VerdictTag } from "@/components/report/verdict-badge";
import { SAMPLES, SAMPLES_DATE } from "@/lib/samples";
import type { Verdict } from "@/lib/supabase/types";
import { formatCount } from "@/lib/utils";
import { Reveal } from "./reveal";

const TILE_COUNT = 6;

/** Fills the places after our real reports. Never give these a verdict: we have no public report to back one. */
const UNCHECKED = ["Portable blender", "Cat water fountain", "Resistance bands"];

type Tile = { name: string; href: string; detail: string; verdict?: Verdict; score?: number };

const TILES: Tile[] = [
  ...SAMPLES.toSorted((a, b) => b.report.result.market.reviewVolume - a.report.result.market.reviewVolume).map(
    ({ slug, name, report }) => ({
      name,
      href: `/sample/${slug}`,
      detail: `${formatCount(report.result.market.reviewVolume)} reviews on rivals`,
      verdict: report.verdict,
      score: report.score,
    }),
  ),
  ...UNCHECKED.map((name) => ({
    name,
    href: `/dashboard?q=${encodeURIComponent(name.toLowerCase())}`,
    detail: "No public report yet",
  })),
].slice(0, TILE_COUNT);

export function Trending() {
  return (
    <section className="mx-auto max-w-[1080px] px-4 py-20 sm:px-6 sm:py-28">
      <Reveal>
        <h2 className="label-type text-5xl text-balance sm:text-7xl">Trending checks</h2>
        <p className="mt-3 max-w-[55ch] text-lg text-muted">
          Real reports from {SAMPLES_DATE}, ranked by how many reviews rivals have. Then three for you to call.
        </p>
      </Reveal>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile, index) => (
          <Reveal as="li" key={tile.name} index={index}>
            <TrendingTile tile={tile} rank={index + 1} />
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function TrendingTile({ tile, rank }: { tile: Tile; rank: number }) {
  const { name, href, detail, verdict, score } = tile;
  return (
    <Link
      href={href}
      className="ticket-shape group flex h-full min-h-52 flex-col justify-between gap-6 bg-shelf p-5 pr-7 transition-transform duration-200 hover:-translate-y-1.5"
    >
      <span className="flex items-start justify-between gap-4">
        <span className="label-type text-6xl text-ink/65">#{rank}</span>
        {verdict ? (
          <span className="flex items-center gap-2">
            <span className="label-type text-2xl">{score}</span>
            <VerdictTag verdict={verdict} />
          </span>
        ) : (
          <span className="tag-shape label-type bg-line py-1.5 pr-4 pl-2.5 text-xl">Your call</span>
        )}
      </span>
      <span>
        <span className="block text-2xl leading-tight font-bold">{name}</span>
        <span className="mt-1 block text-muted">{detail}</span>
        <span className="mt-3 flex items-center gap-2 font-semibold">
          {verdict ? "Read the report" : "Check it free"}
          <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}
