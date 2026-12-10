import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

type SectionProps = { id?: string; className?: string; children: ReactNode };

/** One landing section: shared width, gutters and breathing room. */
export function Section({ id, className, children }: SectionProps) {
  return (
    <section id={id} className={cn("scroll-mt-16 px-4 py-20 sm:px-8 sm:py-24", className)}>
      <div className="mx-auto max-w-[1240px]">{children}</div>
    </section>
  );
}

export function SectionHeading({ title, className, children }: { title: string; className?: string; children?: ReactNode }) {
  return (
    <Reveal className={cn("mb-12 flex flex-wrap items-end justify-between gap-x-16 gap-y-5 sm:mb-16", className)}>
      <h2 className="display-type max-w-[18ch] text-[clamp(2.5rem,5.6vw,4.75rem)] text-balance">{title}</h2>
      {children && <p className="max-w-[36ch] text-lg text-muted sm:text-xl">{children}</p>}
    </Reveal>
  );
}
