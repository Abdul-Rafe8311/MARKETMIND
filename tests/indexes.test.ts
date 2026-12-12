import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migratedDatabase } from "./database";

let db: PGlite;

beforeAll(async () => {
  db = await migratedDatabase();
});

afterAll(() => db.close());

describe("indexes", () => {
  it.each([
    ["price_watches", "price_watches_checked_idx"],
    ["cache", "cache_expires_idx"],
    ["report_costs", "report_costs_created_idx"],
    ["profiles", "profiles_created_idx"],
    ["email_log", "email_log_report_idx"],
    ["admin_audit_log", "admin_audit_log_target_idx"],
  ])("%s has %s", async (table, index) => {
    const { rows } = await db.query("select 1 from pg_indexes where schemaname = 'public' and tablename = $1 and indexname = $2", [table, index]);
    expect(rows).toHaveLength(1);
  });

  it("can be run twice without harm", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync(new URL("../supabase/migrations/0012_more_indexes.sql", import.meta.url), "utf8");
    await expect(db.exec(sql)).resolves.not.toThrow();
  });
});
