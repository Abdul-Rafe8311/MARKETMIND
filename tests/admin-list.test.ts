import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migratedDatabase } from "./database";

const USERS = [
  ["aaaaaaaa-0000-4000-8000-000000000001", "ann@example.com", 0],
  ["bbbbbbbb-0000-4000-8000-000000000002", "bob@example.com", 3],
  ["cccccccc-0000-4000-8000-000000000003", "cy@example.com", 1],
  ["dddddddd-0000-4000-8000-000000000004", "dee@example.com", 2],
] as const;

type Row = { email: string; total_reports: string; total_count: string; plan: string };

let db: PGlite;

const list = async (sort: string, desc: boolean, limit = 25, offset = 0, search = ""): Promise<Row[]> =>
  (await db.query<Row>("select * from public.admin_list_users($1, $2, $3, $4, $5)", [search, sort, desc, limit, offset])).rows;

beforeAll(async () => {
  db = await migratedDatabase();
  for (const [index, [id, email, reports]] of USERS.entries()) {
    await db.query("insert into auth.users (id, email, created_at) values ($1, $2, now() - make_interval(days => $3))", [id, email, 10 - index]);
    await db.query("update public.profiles set plan = 'max' where id = $1", [id]);
    for (let run = 0; run < reports; run += 1) await db.query("insert into public.reports (user_id, query) values ($1, 'ice roller')", [id]);
  }
});

afterAll(() => db.close());

describe("the admin users list", () => {
  it("counts each person's reports", async () => {
    const rows = await list("joined", false);
    expect(rows.map((row) => [row.email, Number(row.total_reports)])).toEqual([
      ["ann@example.com", 0],
      ["bob@example.com", 3],
      ["cy@example.com", 1],
      ["dee@example.com", 2],
    ]);
  });

  it("sorts by report count over everyone, before cutting the page", async () => {
    const page = await list("reports", true, 2, 0);
    expect(page.map((row) => row.email)).toEqual(["bob@example.com", "dee@example.com"]);
    expect((await list("reports", true, 2, 2)).map((row) => row.email)).toEqual(["cy@example.com", "ann@example.com"]);
  });

  it("keeps the order of the sort on the page it returns", async () => {
    expect((await list("email", true, 3, 0)).map((row) => row.email)).toEqual(["dee@example.com", "cy@example.com", "bob@example.com"]);
  });

  it("counts reports only for the people on the page, and still reports the full total", async () => {
    const rows = await list("joined", true, 1, 1);
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe("cy@example.com");
    expect(Number(rows[0].total_reports)).toBe(1);
    expect(Number(rows[0].total_count)).toBe(4);
  });

  it("searches, and totals the matches", async () => {
    const rows = await list("joined", false, 25, 0, "BO");
    expect(rows.map((row) => row.email)).toEqual(["bob@example.com"]);
    expect(Number(rows[0].total_count)).toBe(1);
  });

  it("still finds one person by id", async () => {
    const { rows } = await db.query<Row>("select * from public.admin_list_users('', 'joined', true, 1, 0, $1)", [USERS[1][0]]);
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].total_reports)).toBe(3);
  });

  it("is not sortable by a column the caller makes up", async () => {
    expect((await list("email; drop table public.reports", false)).length).toBe(4);
    expect(Number((await db.query<{ n: string }>("select count(*) as n from public.reports")).rows[0].n)).toBe(6);
  });
});
