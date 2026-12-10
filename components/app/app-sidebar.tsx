"use client";

import { Bookmark, CircleUser, FileText, LayoutDashboard, Menu, Plus, X, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; Icon: LucideIcon };

const ITEMS: Item[] = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/new", label: "New report", Icon: Plus },
  { href: "/reports", label: "My reports", Icon: FileText },
  { href: "/saved", label: "Saved", Icon: Bookmark },
];
const UPGRADE: Item = { href: "/pricing", label: "Upgrade", Icon: Zap };
const ACCOUNT: Item = { href: "/account", label: "Account", Icon: CircleUser };

/** Always there on a computer. On a phone, a bar with a menu that slides in. */
export function AppSidebar({ plan }: { plan: Plan }) {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();

  return (
    <>
      <header className="flex items-center justify-between border-b border-line px-4 py-2 lg:hidden">
        <Logo />
        <Button variant="ghost" onClick={() => menu.current?.showModal()} aria-label="Open menu">
          <Menu aria-hidden className="size-6" />
        </Button>
      </header>
      {/* A click on the dialog itself, rather than what's in it, is a click outside the menu. */}
      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(event) => event.target === menu.current && close()}
        className="m-0 h-dvh max-h-none w-64 max-w-[85vw] bg-panel text-on-panel backdrop:bg-black/60 open:animate-slide-in lg:hidden"
      >
        <div className="flex h-full flex-col p-4">
          <div className="mb-4 flex items-center justify-between">
            <Logo />
            <Button variant="ghost" onClick={close} aria-label="Close menu">
              <X aria-hidden className="size-6" />
            </Button>
          </div>
          <NavLinks plan={plan} onNavigate={close} />
        </div>
      </dialog>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-panel p-4 text-on-panel lg:flex">
        <div className="mb-6">
          <Logo />
        </div>
        <NavLinks plan={plan} />
      </aside>
    </>
  );
}

function NavLinks({ plan, onNavigate }: { plan: Plan; onNavigate?: () => void }) {
  const path = usePathname();
  const items = plan === "max" ? [...ITEMS, ACCOUNT] : [...ITEMS, UPGRADE, ACCOUNT];
  return (
    <>
      <nav aria-label="Main">
        <ul className="space-y-1">
          {items.map(({ href, label, Icon }) => {
            // An open report belongs to My reports.
            const active = path === href || (href === "/reports" && path.startsWith("/report/"));
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold transition-colors focus-visible:outline-ticket",
                    active ? "bg-ticket text-on-ticket" : "hover:bg-on-panel/10",
                  )}
                >
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-auto flex gap-4 px-3 pt-6 text-sm text-on-panel/75">
        <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          Privacy
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          Terms
        </Link>
      </p>
    </>
  );
}
