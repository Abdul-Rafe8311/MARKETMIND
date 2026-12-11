"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { CARD } from "./ui/card";

/** The navbar's links, on a phone. */
export function SiteMenu({ links }: { links: { href: string; label: string }[] }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  return (
    <>
      <Button variant="ghost" popoverTarget={id} aria-label="Open menu" className="size-11 shrink-0 px-0 md:hidden">
        <Menu aria-hidden className="size-6" />
      </Button>
      <div ref={menu} id={id} popover="auto" className={cn(CARD, "inset-x-3 top-20 bottom-auto m-0 w-auto p-3 shadow-lift sm:p-3")}>
        <nav aria-label="Menu">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => menu.current?.hidePopover()}
              className="flex min-h-12 items-center rounded-full px-4 text-lg font-semibold hover:bg-ink/5"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
