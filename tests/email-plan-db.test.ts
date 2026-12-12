import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migratedDatabase } from "./database";

let db: PGlite;

async function userOn(id: string, plan: string, override: string | null = null) {
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.com`]);
  await db.query("update public.profiles set plan = $2, plan_override = $3 where id = $1", [id, plan, override]);
}

const claim = (user: string) => db.query("select public.claim_email_slot($1, 'manual', null, 20) as id", [user]);

beforeAll(async () => {
  db = await migratedDatabase();
  await userOn("aaaaaaaa-0000-4000-8000-00000000000f", "free");
  await userOn("aaaaaaaa-0000-4000-8000-0000000000a1", "pro");
  await userOn("aaaaaaaa-0000-4000-8000-0000000000a2", "max");
  await userOn("aaaaaaaa-0000-4000-8000-0000000000a3", "free", "pro");
  await userOn("aaaaaaaa-0000-4000-8000-0000000000a4", "max", "free");
});

afterAll(() => db.close());

describe("who the database lets take an email slot", () => {
  it("turns away a free account, with a permission error", async () => {
    await expect(claim("aaaaaaaa-0000-4000-8000-00000000000f")).rejects.toMatchObject({ code: "42501" });
    expect((await db.query("select count(*)::int as n from public.email_log")).rows[0]).toEqual({ n: 0 });
  });

  it.each(["aaaaaaaa-0000-4000-8000-0000000000a1", "aaaaaaaa-0000-4000-8000-0000000000a2", "aaaaaaaa-0000-4000-8000-0000000000a3"])("lets %s through", async (user) => {
    const { rows } = await claim(user);
    expect(rows[0]).toMatchObject({ id: expect.any(String) });
  });

  it("follows an admin override down as well as up", async () => {
    await expect(claim("aaaaaaaa-0000-4000-8000-0000000000a4")).rejects.toMatchObject({ code: "42501" });
  });

  it("still enforces the daily limit for a paid account", async () => {
    const user = "aaaaaaaa-0000-4000-8000-0000000000a1";
    await expect(db.query("select public.claim_email_slot($1, 'manual', null, 1)", [user])).rejects.toMatchObject({ code: "54000" });
  });
});
