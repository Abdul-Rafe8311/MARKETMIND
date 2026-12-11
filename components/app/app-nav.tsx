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
  Radar,
  Search,
  ScrollText,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CARD } from "@/components/ui/card";
import { tabClass } from "@/components/ui/tabs";
import type { Plan } from "@/lib/supabase/types";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; Icon: LucideIcon };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Research",
    items: [
      { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
      { href: "/new", label: "New research", Icon: Search },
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

const ADMIN_GROUP = {
  title: "Admin",
  items: [
    { href: "/admin", label: "Users", Icon: UsersRound },
    { href: "/admin/audit", label: "Audit log", Icon: ScrollText },
  ],
};

/** The users page stays lit on a user's own page. */
const isActive = (path: string, href: string): boolean => path === href || (href === "/admin" && path.startsWith("/admin/users/"));

/** A card beside the page on a computer, and a row of pills above it on anything smaller. */
export function AppNav({ plan, admin = false }: { plan?: Plan; admin?: boolean }) {
  const path = usePathname();
  const groups = admin ? [...GROUPS, ADMIN_GROUP] : GROUPS;
  const pills = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const link = pills.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) pills.current?.scrollTo({ left: link.offsetLeft - 16 });
  }, [path]);

  return (
    <>
      <nav aria-label="Your account" className="px-3 pt-4 lg:hidden">
        <ul
          ref={pills}
          className="tone-light relative flex gap-1 overflow-x-auto rounded-full border border-line p-1.5 shadow-card [scrollbar-width:none]"
        >
          {groups
            .flatMap(({ items }) => items)
            .map(({ href, label }) => (
              <li key={href}>
                <Link href={href} aria-current={isActive(path, href) ? "page" : undefined} className={tabClass(isActive(path, href))}>
                  {label}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
      <aside className={cn(CARD, "sticky top-22 mt-12 mb-28 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto p-4 sm:p-4 lg:block")}>
        <nav aria-label="Your account" className="space-y-5">
          {groups.map(({ title, items }) => (
            <div key={title}>
              <p className="mb-1 px-4 text-sm text-muted">{title}</p>
              <ul className="space-y-0.5">
                {items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} active={isActive(path, item.href)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {plan && <p className="mt-5 px-4 text-sm text-muted">You&apos;re on {PLANS[plan].name}</p>}
      </aside>
    </>
  );
}

function NavLink({ item: { href, label, Icon }, active }: { item: Item; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 items-center gap-3 rounded-full px-4 font-semibold transition-colors",
        active ? "text-on-brand" : "hover:bg-ink/5",
      )}
    >
      {active && (
        <m.span layoutId="app-nav" transition={{ type: "spring", stiffness: 500, damping: 40 }} className="absolute inset-0 rounded-full bg-brand" />
      )}
      <Icon aria-hidden className="relative size-5 shrink-0" />
      <span className="relative">{label}</span>
    </Link>
  );
}
