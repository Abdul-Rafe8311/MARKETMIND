"use client";

import { useEffect, useRef, useState } from "react";
import type { SectionLink } from "@/lib/report-sections";
import { cn } from "@/lib/utils";

/** Stays at the top of a report and marks the section being read. */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const list = useRef<HTMLUListElement>(null);
  const active = useActiveSection(sections);

  // Slides the bar sideways on a phone. scrollIntoView would move the page too.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) list.current?.scrollTo({ left: link.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Report sections" className="sticky top-0 z-20 -mx-4 mb-5 border-b border-line bg-paper px-4 sm:-mx-6 sm:px-6">
      <ul ref={list} className="relative flex gap-5 overflow-x-auto [scrollbar-width:none]">
        {sections.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={id === active ? "true" : undefined}
              className={cn(
                "flex min-h-12 items-center border-b-4 border-transparent font-semibold whitespace-nowrap text-muted transition-colors hover:text-ink",
                id === active && "border-ticket text-ink",
              )}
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
