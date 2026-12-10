import type { ReactNode } from "react";

export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="label-type text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-[65ch] text-muted">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
