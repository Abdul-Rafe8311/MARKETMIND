"use client";

import { useEffect, useRef, useState } from "react";
import { tabClass } from "@/components/ui/tabs";
import type { SectionLink } from "@/lib/report-sections";

/** Floats under the navbar and marks the section being read. Its margins cancel out, so it takes up no room. */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const list = useRef<HTMLUListElement>(null);
  const active = useActiveSection(sections);

  // Slides the bar sideways on a phone. scrollIntoView would move the page too.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) list.current?.scrollTo({ left: link.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Report sections" className="pointer-events-none sticky top-20 z-20 -mt-30 mb-16 flex h-14 justify-center px-3">
      <ul ref={list} className="tone-light pointer-events-auto relative flex h-full max-w-full gap-1 overflow-x-auto rounded-full border border-line p-1.5 shadow-lift [scrollbar-width:none]">
        {sections.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={id === active ? "true" : undefined}
              className={tabClass(id === active)}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The last section whose top has passed the upper third of the screen, or the last one at the bottom of the page. */
function useActiveSection(sections: SectionLink[]): string {
  const [active, setActive] = useState(sections[0].id);

  useEffect(() => {
    function update() {
      const line = window.innerHeight / 3;
      const passed = sections.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= line;
      });
      const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
      setActive((atBottom ? sections.at(-1) : passed.at(-1))?.id ?? sections[0].id);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  return active;
}
