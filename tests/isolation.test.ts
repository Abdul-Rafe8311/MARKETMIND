import { readdirSync, readFileSync } from "node:fs";
import { PGlite, type Results } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs the real migrations in an in-memory Postgres, then reads as each user would.
const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);
const USER_A = "aaaaaaaa-0000-4000-8000-000000000001";
const USER_B = "bbbbbbbb-0000-4000-8000-000000000002";
const PRIVATE_TABLES = ["reports", "report_steps", "report_insights", "report_margins", "price_watches", "price_snapshots", "saved_competitors"];

const SUPABASE_STANDIN = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key, email text, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}',
    last_sign_in_at timestamptz, created_at timestamptz default now()
  );
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  create publication supabase_realtime;
`;

type Row = Record<string, unknown>;

let db: PGlite;
let reportA: string;

/** Runs a query with the rights of a signed-in user, or of a visitor when there is none. */
async function queryAs(userId: string | null, sql: string): Promise<Results<Row>> {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return tx.query<Row>(sql);
  });
}

async function startReport(userId: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>("select public.start_report($1, 'ice roller') as id", [userId]);
  return rows[0].id;
}

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(SUPABASE_STANDIN);
  for (const file of readdirSync(MIGRATIONS)
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  await db.query("insert into auth.users values ($1, 'a@example.com'), ($2, 'b@example.com')", [USER_A, USER_B]);
  // Both on Max, so only ownership can hide a row.
  await db.exec("update public.profiles set plan = 'max'");

  reportA = await startReport(USER_A);
  await db.query("select public.complete_report($1, 'GO', 80, '{}', '{}', '{}')", [reportA]);
  await db.query("insert into public.price_watches (report_id, product) values ($1, 'ice roller')", [reportA]);
  await db.query("insert into public.price_snapshots (report_id, min_price, median_price, max_price, listing_count) values ($1, 1, 2, 3, 4)", [
    reportA,
  ]);
  await db.query("insert into public.saved_competitors (user_id, report_id, link, competitor) values ($1, $2, 'https://example.com', '{}')", [
    USER_A,
    reportA,
  ]);
}, 60_000);

afterAll(() => db.close());

describe("a user's data stays theirs", () => {
  it.each(PRIVATE_TABLES)("%s: only its owner reads it", async (table) => {
    const read = (userId: string) => queryAs(userId, `select * from public.${table}`);
    expect((await read(USER_A)).rows.length).toBeGreaterThan(0);
    expect((await read(USER_B)).rows).toEqual([]);
    await expect(queryAs(null, `select * from public.${table}`)).rejects.toThrow("permission denied");
  });

  it("knowing a report's id doesn't open it", async () => {
    const { rows } = await queryAs(USER_B, `select * from public.reports where id = '${reportA}'`);
    expect(rows).toEqual([]);
  });

  it("every table has row-level security on", async () => {
    const { rows } = await db.query(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it("nobody can give themselves a report or a plan", async () => {
    await expect(queryAs(USER_B, `insert into public.reports (user_id, query) values ('${USER_A}', 'ice roller')`)).rejects.toThrow(
      "permission denied",
    );
    await expect(queryAs(USER_B, "update public.profiles set plan = 'pro'")).rejects.toThrow("permission denied");
  });

  it("the same search gives each user their own report", async () => {
    const reportB = await startReport(USER_B);
    const ids = async (userId: string) => (await queryAs(userId, "select id from public.reports")).rows.map(({ id }) => id);
    expect(reportB).not.toBe(reportA);
    expect(await ids(USER_A)).toEqual([reportA]);
    expect(await ids(USER_B)).toEqual([reportB]);
  });

  it("each user has their own quota", async () => {
    const quota = async (userId: string) => (await queryAs(userId, "select id, reports_used from public.profiles")).rows;
    await startReport(USER_A);
    expect(await quota(USER_A)).toEqual([{ id: USER_A, reports_used: 2 }]);
    expect(await quota(USER_B)).toEqual([{ id: USER_B, reports_used: 1 }]);
  });

  it("one user running out doesn't stop the other", async () => {
    await db.query("update public.profiles set plan = 'free', reports_used = 3 where id = $1", [USER_A]);
    expect(await startReport(USER_A)).toBeNull();
    expect(await startReport(USER_B)).not.toBeNull();
  });
});
