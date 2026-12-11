import { readdirSync, readFileSync } from "node:fs";
import { PGlite, type Results } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs the real migrations in an in-memory Postgres, with the owner's account in place before 0006 runs.
const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);
const ADMIN = "aaaaaaaa-0000-4000-8000-000000000001";
const USER = "bbbbbbbb-0000-4000-8000-000000000002";
const OTHER = "cccccccc-0000-4000-8000-000000000003";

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

/** Runs a query with the rights of a signed-in user. */
async function queryAs(userId: string, sql: string): Promise<Results<Row>> {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    await tx.exec("set local role authenticated");
    return tx.query<Row>(sql);
  });
}

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(SUPABASE_STANDIN);
  const files = readdirSync(MIGRATIONS).sort();
  for (const file of files.filter((name) => name < "0006")) await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, last_sign_in_at) values
      ($1, 'Abdul.Rafe8311@gmail.com', '{"full_name":"Abdul"}', '{"provider":"google"}', now()),
      ($2, 'buyer@example.com', '{"display_name":"Sam Seller"}', '{"provider":"email"}', now() - interval '3 days'),
      ($3, 'other@example.com', '{}', '{"provider":"email"}', null)`,
    [ADMIN, USER, OTHER],
  );
  for (const file of files.filter((name) => name >= "0006")) await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
}, 60_000);

afterAll(() => db.close());

describe("who is an admin", () => {
  it("only the owner's email is, whatever its capitals", async () => {
    const { rows } = await db.query("select id from public.profiles where is_admin");
    expect(rows).toEqual([{ id: ADMIN }]);
  });

  it("nobody can grant it to themselves", async () => {
    await expect(queryAs(USER, "update public.profiles set is_admin = true")).rejects.toThrow("permission denied");
  });

  it("the guard refuses anyone else", async () => {
    await expect(db.query("select public.assert_admin($1)", [USER])).rejects.toThrow("Not an admin");
    await expect(db.query("select public.assert_admin($1)", [ADMIN])).resolves.toBeDefined();
  });

  it("browsers can't call the guard", async () => {
    await expect(queryAs(ADMIN, `select public.assert_admin('${ADMIN}')`)).rejects.toThrow("permission denied");
  });
});
