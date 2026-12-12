import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migratedDatabase } from "./database";

const USER = "aaaaaaaa-0000-4000-8000-000000000001";

let db: PGlite;

type Start = { report_id?: string | null; blocked?: string };

async function begin(): Promise<Start> {
  const { rows } = await db.query<{ result: Start }>("select public.begin_report($1, 'ice roller') as result", [USER]);
  return rows[0].result;
}

async function fail(reportId: string, capped: boolean): Promise<void> {
  await db.query("select public.fail_report($1, $2)", [reportId, capped]);
}

async function used(): Promise<number> {
  const { rows } = await db.query<{ reports_used: number }>("select reports_used from public.profiles where id = $1", [USER]);
  return rows[0].reports_used;
}

beforeAll(async () => {
  db = await migratedDatabase();
  await db.query("insert into auth.users (id, email) values ($1, 'a@example.com')", [USER]);
});

afterAll(() => db.close());

beforeEach(async () => {
  await db.query("delete from public.reports where user_id = $1", [USER]);
  await db.query("update public.profiles set plan = 'max', reports_used = 0, bonus_reports = 0 where id = $1", [USER]);
});

describe("starting research", () => {
  it("starts a report and spends one credit", async () => {
    const start = await begin();
    expect(start.report_id).toEqual(expect.any(String));
    expect(await used()).toBe(1);
  });

  it("allows only one report running at a time", async () => {
    await begin();
    expect(await begin()).toEqual({ blocked: "running" });
    expect(await used()).toBe(1);
  });

  it("does not let a run that died more than 10 minutes ago block the next one", async () => {
    await begin();
    await db.query("update public.reports set created_at = now() - interval '11 minutes' where user_id = $1", [USER]);
    expect((await begin()).report_id).toEqual(expect.any(String));
  });

  it("allows ten starts an hour, then says to wait", async () => {
    for (let start = 0; start < 10; start += 1) {
      const { report_id } = await begin();
      await db.query("select public.complete_report($1, 'GO', 80, '{}', '{}', null)", [report_id]);
    }
    expect(await begin()).toEqual({ blocked: "hourly" });
  });

  it("counts a failed report toward the hour, so a loop of failures is stopped", async () => {
    for (let start = 0; start < 10; start += 1) {
      const { report_id } = await begin();
      await fail(report_id as string, false);
    }
    expect(await begin()).toEqual({ blocked: "hourly" });
  });

  it("reports no credits left as a null report, not a block", async () => {
    await db.query("update public.profiles set plan = 'free', reports_used = 3 where id = $1", [USER]);
    expect(await begin()).toEqual({ report_id: null });
  });

  it("lets two requests at once start only one report", async () => {
    const [first, second] = await Promise.all([begin(), begin()]);
    expect([first, second].filter((start) => start.report_id)).toHaveLength(1);
    expect(await used()).toBe(1);
  });
});

describe("refunds", () => {
  it("gives the credit back once, even if the failure is reported twice", async () => {
    const { report_id } = await begin();
    await fail(report_id as string, false);
    await fail(report_id as string, false);
    expect(await used()).toBe(0);
  });

  it("gives back the first three credits for searches that found nothing, then keeps the fourth", async () => {
    for (let run = 0; run < 3; run += 1) {
      const { report_id } = await begin();
      await fail(report_id as string, true);
    }
    expect(await used()).toBe(0);

    const { report_id } = await begin();
    await fail(report_id as string, true);
    expect(await used()).toBe(1);
  });

  it("counts only the last 24 hours of refunds", async () => {
    for (let run = 0; run < 3; run += 1) {
      const { report_id } = await begin();
      await fail(report_id as string, true);
    }
    await db.query("update public.reports set refunded_at = now() - interval '25 hours' where user_id = $1", [USER]);
    const { report_id } = await begin();
    await fail(report_id as string, true);
    expect(await used()).toBe(0);
  });

  it("always refunds a failure that is not capped, such as a provider outage", async () => {
    for (let run = 0; run < 4; run += 1) {
      const { report_id } = await begin();
      await fail(report_id as string, false);
    }
    expect(await used()).toBe(0);
  });

  it("marks the report failed and its unfinished steps failed", async () => {
    const { report_id } = await begin();
    await fail(report_id as string, true);
    const { rows } = await db.query<{ status: string; steps: string }>(
      "select r.status, (select string_agg(distinct s.status, ',') from public.report_steps s where s.report_id = r.id) as steps from public.reports r where r.id = $1",
      [report_id],
    );
    expect(rows[0]).toEqual({ status: "failed", steps: "failed" });
  });
});

describe("who may call these", () => {
  it.each(["select public.begin_report($1, 'x')", "select public.fail_report($1::text::uuid)"])("refuses signed-in users: %s", async (sql) => {
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query(sql, [USER]);
      }),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("failing stale reports", () => {
  const stale = (minutes: number) =>
    db.query("update public.reports set created_at = now() - make_interval(mins => $2) where user_id = $1", [USER, minutes]);
  const staleCount = async () => (await db.query<{ n: number }>("select public.fail_stale_reports(10) as n")).rows[0].n;

  it("fails a report stuck for over 10 minutes and returns its credit", async () => {
    await begin();
    await stale(11);
    expect(await staleCount()).toBe(1);
    expect(await used()).toBe(0);
    const { rows } = await db.query<{ status: string }>("select status from public.reports where user_id = $1", [USER]);
    expect(rows[0].status).toBe("failed");
  });

  it("leaves a report that is still within its time alone", async () => {
    await begin();
    await stale(9);
    expect(await staleCount()).toBe(0);
    expect(await used()).toBe(1);
  });

  it("leaves finished reports alone and returns each credit once", async () => {
    const { report_id } = await begin();
    await db.query("select public.complete_report($1, 'GO', 80, '{}', '{}', null)", [report_id]);
    await stale(60);
    expect(await staleCount()).toBe(0);
    expect(await used()).toBe(1);
  });

  it("is refused for signed-in users", async () => {
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select public.fail_stale_reports(10)");
      }),
    ).rejects.toThrow(/permission denied/);
  });
});
