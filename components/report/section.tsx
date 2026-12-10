import type { ReactNode } from "react";

type SectionProps = {
  /** Where the section bar links to. */
  id?: string;
  title: string;
  intro?: string;
  children: ReactNode;
};

export function Section({ id, title, intro, children }: SectionProps) {
  return (
    <section id={id} className="mt-14 scroll-mt-20">
      <h2 className="label-type text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-[65ch] text-muted">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
