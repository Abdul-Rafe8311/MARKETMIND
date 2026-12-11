import { Suspense } from "react";
import { OverviewCards } from "@/components/admin/overview-cards";
import { isSort, UsersTable, usersHref } from "@/components/admin/users-table";
import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_FIELD } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { listUsers, loadOverview, type UserQuery } from "@/lib/admin/users";

type SearchParams = Promise<{ q?: string; sort?: string; dir?: string; page?: string }>;

function readQuery({ q, sort, dir, page }: Awaited<SearchParams>): UserQuery {
  const chosen = isSort(sort) ? sort : "joined";
  return {
    search: (q ?? "").trim().slice(0, 100),
    sort: chosen,
    desc: dir ? dir === "desc" : chosen !== "email",
    page: Math.max(1, Number.parseInt(page ?? "1", 10) || 1),
  };
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const query = readQuery(await searchParams);
  return (
    <PageShell className="max-w-[1280px]">
      <h1 className="type-h1">Admin</h1>
      <div className="mt-6 space-y-6">
        <Suspense fallback={<Skeleton className="h-28 rounded-lg" />}>
          <Overview />
        </Suspense>
        <form action="/admin" className="flex flex-wrap gap-2" role="search">
          <label htmlFor="user-search" className="sr-only">
            Search by email, name or phone
          </label>
          <input
            id="user-search"
            name="q"
            defaultValue={query.search}
            placeholder="Search by email, name or phone"
            className={`${ADMIN_FIELD} max-w-md flex-1`}
          />
          <Button type="submit" className="rounded-lg">
            Search
          </Button>
          {query.search && (
            <Button asChild variant="outline" className="rounded-lg">
              <a href={usersHref(query, { search: "", page: 1 })}>Clear</a>
            </Button>
          )}
        </form>
        <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
          <Users query={query} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Overview() {
  return <OverviewCards overview={await loadOverview()} />;
}

async function Users({ query }: { query: UserQuery }) {
  const { users, total } = await listUsers(query);
  return <UsersTable users={users} total={total} query={query} />;
}
