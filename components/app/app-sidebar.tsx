"use client";

import * as m from "framer-motion/m";
import {
  Bookmark,
  ChartNoAxesColumn,
  CircleUser,
  CreditCard,
  Eye,
  History,
  LayoutDashboard,
  Menu,
  Radar,
  Search,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/supabase/types";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; Icon: LucideIcon };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Research",
    items: [
      { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
      { href: "/new", label: "New product research", Icon: Search },
      { href: "/researching", label: "Researching", Icon: Radar },
      { href: "/reports", label: "Research history", Icon: History },
    ],
  },
  {
    title: "Track",
    items: [
      { href: "/saved", label: "Saved products", Icon: Bookmark },
      { href: "/trends", label: "Market trends", Icon: ChartNoAxesColumn },
      { href: "/watch", label: "Price watch", Icon: Eye },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/subscription", label: "Subscription", Icon: CreditCard },
      { href: "/settings", label: "Settings", Icon: Settings },
      { href: "/profile", label: "Profile", Icon: CircleUser },
    ],
  },
];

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
        <div className="flex min-h-full flex-col p-4">
          <div className="mb-4 flex items-center justify-between">
            <Logo />
            <Button variant="ghost" onClick={close} aria-label="Close menu">
              <X aria-hidden className="size-6" />
            </Button>
          </div>
          <NavLinks plan={plan} onNavigate={close} />
        </div>
      </dialog>
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-panel p-4 text-on-panel lg:flex">
        <div className="mb-6">
          <Logo />
        </div>
        <NavLinks plan={plan} />
      </aside>
    </>
  );
}

function NavLinks({ plan, onNavigate }: { plan: Plan; onNavigate?: () => void }) {
  // The menu and the sidebar each have their own highlight, which slides between links.
  const markId = useId();
  return (
    <>
      <nav aria-label="Main" className="space-y-5">
        {GROUPS.map(({ title, items }) => (
          <div key={title}>
            <p className="mb-1 px-3 text-sm text-on-panel/60">{title}</p>
            <NavGroup items={items} markId={markId} onNavigate={onNavigate} />
          </div>
        ))}
      </nav>
      <p className="mt-5 px-3 text-sm text-on-panel/75">You&apos;re on {PLANS[plan].name}</p>
      <p className="mt-auto flex gap-4 px-3 pt-4 text-sm text-on-panel/75">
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

function NavGroup({ items, markId, onNavigate }: { items: Item[]; markId: string; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <ul className="space-y-0.5">
      {items.map(({ href, label, Icon }) => {
        // An open report belongs to the history.
        const active = path === href || (href === "/reports" && path.startsWith("/report/"));
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold transition-colors focus-visible:outline-ticket",
                active ? "text-on-ticket" : "hover:bg-on-panel/10",
              )}
            >
              {active && (
                <m.span
                  layoutId={markId}
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  className="absolute inset-0 rounded-lg bg-ticket"
                />
              )}
              <Icon aria-hidden className="relative size-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="relative">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
