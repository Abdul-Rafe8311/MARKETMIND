import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migratedDatabase } from "./database";

const USER = "aaaaaaaa-0000-4000-8000-000000000001";
const MIGRATION = readFileSync(new URL("../supabase/migrations/0013_profile_write_lock.sql", import.meta.url), "utf8");

let db: PGlite;
let columns: string[];

/** Runs one statement with the rights of the signed-in user. */
async function asUser(sql: string, params: unknown[] = []): Promise<unknown> {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [USER]);
    await tx.exec("set local role authenticated");
    return tx.query(sql, params);
  });
}

beforeAll(async () => {
  db = await migratedDatabase();
  await db.query("insert into auth.users (id, email) values ($1, 'a@example.com')", [USER]);
  columns = (
    await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'profiles'")
  ).rows.map((row) => row.column_name);
});

afterAll(() => db.close());

describe("writing to your own profile", () => {
  it("covers every column, so a new one can't be forgotten", () => {
    expect(columns).toEqual(expect.arrayContaining(["plan", "reports_used", "is_admin", "plan_override", "bonus_reports", "quota_resets_at", "stripe_customer_id"]));
  });

  it("is refused for every column", async () => {
    for (const column of columns) {
      await expect(asUser(`update public.profiles set ${column} = ${column} where id = $1`, [USER]), column).rejects.toThrow(/permission denied/);
    }
  });

  it("refuses making, deleting or emptying profiles", async () => {
    await expect(asUser("insert into public.profiles (id) values (gen_random_uuid())")).rejects.toThrow(/permission denied/);
    await expect(asUser("delete from public.profiles where id = $1", [USER])).rejects.toThrow(/permission denied/);
    await expect(asUser("truncate public.profiles")).rejects.toThrow(/permission denied/);
  });

  it("still lets people read their own profile, which the paywall rules depend on", async () => {
    const result = (await asUser("select plan from public.profiles where id = $1", [USER])) as { rows: unknown[] };
    expect(result.rows).toHaveLength(1);
  });

  it("takes back a grant someone made by hand in the dashboard", async () => {
    await db.exec("grant update (plan, reports_used) on public.profiles to authenticated; grant insert on public.profiles to authenticated");
    await expect(asUser("update public.profiles set plan = 'max' where id = $1", [USER])).resolves.toBeDefined();

    await db.exec(MIGRATION);
    await expect(asUser("update public.profiles set plan = 'max' where id = $1", [USER])).rejects.toThrow(/permission denied/);
    await expect(asUser("update public.profiles set reports_used = 0 where id = $1", [USER])).rejects.toThrow(/permission denied/);
    await expect(asUser("insert into public.profiles (id) values (gen_random_uuid())")).rejects.toThrow(/permission denied/);
  });

  it("leaves the server's own access alone", async () => {
    await expect(db.exec("set role service_role; update public.profiles set plan = 'pro'; reset role;")).resolves.toBeDefined();
  });
});
