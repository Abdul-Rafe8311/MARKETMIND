import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = { white: "tone-light", blush: "tone-blush", brand: "tone-brand", deep: "tone-deep" };

export type Tone = keyof typeof TONES;

type SectionProps = { id?: string; tone?: Tone; className?: string; children: ReactNode };

/** A full-width band. Its rounded top slides up over the band before. */
export function Section({ id, tone = "white", className, children }: SectionProps) {
  return (
    <section
      id={id}
      className={cn(
        TONES[tone],
        "relative -mt-10 scroll-mt-20 rounded-t-[2.5rem] px-4 pt-16 pb-28 sm:-mt-14 sm:rounded-t-[4rem] sm:px-8 sm:pt-24 sm:pb-36",
        className,
      )}
    >
      <div className="mx-auto max-w-[1240px]">{children}</div>
    </section>
  );
}

/** The heading at the top of a band. */
export function SectionHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-8 sm:mb-12">
      <h2 className="type-h2 max-w-[20ch]">{title}</h2>
      {intro && <p className="type-lead mt-4 max-w-[56ch] text-muted">{intro}</p>}
    </div>
  );
}

type PageHeroProps = { title: string; intro?: string; before?: ReactNode; children?: ReactNode };

/** The burgundy band a page opens with. Starts behind the floating navbar. */
export function PageHero({ title, intro, before, children }: PageHeroProps) {
  return (
    <header className="tone-brand -mt-18 px-4 pt-28 pb-28 sm:px-8 sm:pt-34 sm:pb-36">
      <div className="mx-auto max-w-[1240px] animate-appear">
        {before}
        <h1 className="type-h1 max-w-[22ch] break-words">{title}</h1>
        {intro && <p className="type-lead mt-5 max-w-[56ch] text-muted">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
