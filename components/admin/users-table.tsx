import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { PAGE_SIZE, SORTS, type AdminUser, type Sort, type UserQuery } from "@/lib/admin/users";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn, formatCount, formatDate } from "@/lib/utils";
import { ADMIN_CARD } from "./admin-ui";

const COLUMNS: { label: string; sort?: Sort }[] = [
  { label: "Email", sort: "email" },
  { label: "Name" },
  { label: "Phone" },
  { label: "Signs in with" },
  { label: "Plan", sort: "plan" },
  { label: "This month", sort: "used" },
  { label: "Reports", sort: "reports" },
  { label: "Joined", sort: "joined" },
  { label: "Last active", sort: "active" },
];

const PLAN_TONE: Record<Plan, BadgeTone> = { free: "neutral", pro: "brand", max: "brand" };

export function isSort(value: string | undefined): value is Sort {
  return SORTS.some((sort) => sort === value);
}

/** The address of the list with some of its settings changed. */
export function usersHref(query: UserQuery, changes: Partial<UserQuery>): string {
  const next = { ...query, ...changes };
  const params = new URLSearchParams();
  if (next.search) params.set("q", next.search);
  if (next.sort !== "joined") params.set("sort", next.sort);
  if (next.sort !== "joined" || !next.desc) params.set("dir", next.desc ? "desc" : "asc");
  if (next.page > 1) params.set("page", String(next.page));
  const text = params.toString();
  return text ? `/admin?${text}` : "/admin";
}

export function UsersTable({ users, total, query }: { users: AdminUser[]; total: number; query: UserQuery }) {
  return (
    <section className={cn(ADMIN_CARD, "p-0")}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[66rem] text-left text-sm">
          <caption className="sr-only">Users</caption>
          <thead>
            <tr className="border-b border-line">
              {COLUMNS.map(({ label, sort }) => (
                <th
                  key={label}
                  scope="col"
                  aria-sort={sort === query.sort ? (query.desc ? "descending" : "ascending") : undefined}
                  className="px-4 py-3 font-semibold whitespace-nowrap"
                >
                  {sort ? <SortLink label={label} sort={sort} query={query} /> : label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </tbody>
        </table>
      </div>
      {users.length === 0 && (
        <p className="px-4 py-10 text-center text-muted">
          {query.search ? `No one matches "${query.search}".` : total > 0 ? "Nothing on this page." : "No users yet."}
        </p>
      )}
      <Pager total={total} query={query} />
    </section>
  );
}

function SortLink({ label, sort, query }: { label: string; sort: Sort; query: UserQuery }) {
  const current = query.sort === sort;
  const Arrow = query.desc ? ArrowDown : ArrowUp;
  return (
    <Link
      href={usersHref(query, { sort, desc: current ? !query.desc : sort !== "email", page: 1 })}
      className="inline-flex min-h-9 items-center gap-1 hover:underline"
    >
      {label}
      {current && <Arrow aria-hidden className="size-4" />}
    </Link>
  );
}

function UserRow({ user }: { user: AdminUser }) {
  const { id, email, name, phone, signIn, plan, override, usedThisMonth, limitThisMonth, totalReports, joined, lastActive } = user;
  return (
    <tr className="hover:bg-shelf">
      <td className="px-4 py-3 font-semibold">
        <Link href={`/admin/users/${id}`} className="underline underline-offset-4">
          {email ?? "No email"}
        </Link>
      </td>
      <td className="px-4 py-3">{name ?? <span className="text-muted">None</span>}</td>
      <td className="px-4 py-3 whitespace-nowrap tabular-nums">{phone ?? <span className="text-muted">None</span>}</td>
      <td className="px-4 py-3 whitespace-nowrap">{signIn}</td>
      <td className="px-4 py-3 whitespace-nowrap">
        <Badge tone={PLAN_TONE[plan]} className="rounded-lg px-2.5 py-0.5">
          {PLANS[plan].name}
        </Badge>
        {override && <span className="ml-2 text-xs text-muted">set by hand</span>}
      </td>
      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
        {formatCount(usedThisMonth)} of {formatCount(limitThisMonth)}
      </td>
      <td className="px-4 py-3 tabular-nums">{formatCount(totalReports)}</td>
      <td className="px-4 py-3 whitespace-nowrap">{formatDate(joined)}</td>
      <td className="px-4 py-3 whitespace-nowrap">{lastActive ? formatDate(lastActive) : <span className="text-muted">Never</span>}</td>
    </tr>
  );
}

function Pager({ total, query }: { total: number; query: UserQuery }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = total === 0 ? 0 : (query.page - 1) * PAGE_SIZE + 1;
  const last = Math.min(total, query.page * PAGE_SIZE);
  const link = "inline-flex min-h-11 items-center gap-1 rounded-lg border border-line px-3 font-semibold hover:border-brand";
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <p className="text-muted">
        {first} to {last} of {formatCount(total)}
      </p>
      <p className="flex items-center gap-2">
        {query.page > 1 && (
          <Link href={usersHref(query, { page: query.page - 1 })} className={link}>
            <ChevronLeft aria-hidden className="size-4" />
            Previous
          </Link>
        )}
        <span className="px-2">
          Page {query.page} of {pages}
        </span>
        {query.page < pages && (
          <Link href={usersHref(query, { page: query.page + 1 })} className={link}>
            Next
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </p>
    </nav>
  );
}
