"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { CARD } from "./ui/card";

/** The navbar's links, on a phone. Signed in, it ends with a way to sign out. */
export function SiteMenu({ links, signOut = false }: { links: { href: string; label: string }[]; signOut?: boolean }) {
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
        {signOut && (
          <form action="/auth/signout" method="post" className="mt-1 border-t border-line pt-1">
            <button className="flex min-h-12 w-full items-center gap-3 rounded-full px-4 text-left text-lg font-semibold hover:bg-ink/5">
              <LogOut aria-hidden className="size-5" />
              Sign out
            </button>
          </form>
        )}
      </div>
    </>
  );
}
