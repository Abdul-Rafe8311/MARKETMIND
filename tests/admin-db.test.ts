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
  const files = readdirSync(MIGRATIONS)
    .filter((name) => name.endsWith(".sql"))
    .sort();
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

const list = async (search = "", sort = "joined", desc = true, limit = 25, offset = 0) =>
  (await db.query<Row>("select * from public.admin_list_users($1, $2, $3, $4, $5)", [search, sort, desc, limit, offset])).rows;

describe("the users list", () => {
  it("shows name, sign-in method, plan and counts for everyone", async () => {
    await db.query("select public.start_report($1, 'ice roller')", [USER]);
    const rows = await list();
    expect(rows).toHaveLength(3);
    const buyer = rows.find((row) => row.id === USER);
    expect(buyer).toMatchObject({
      email: "buyer@example.com",
      name: "Sam Seller",
      provider: "email",
      effective_plan: "free",
      total_reports: 1,
      reports_used: 1,
    });
    expect(rows.find((row) => row.id === ADMIN)).toMatchObject({ name: "Abdul", provider: "google", is_admin: true });
    expect(rows.every((row) => Number(row.total_count) === 3)).toBe(true);
  });

  it("searches by email or by name, ignoring capitals", async () => {
    expect((await list("SAM")).map((row) => row.id)).toEqual([USER]);
    expect((await list("other@")).map((row) => row.id)).toEqual([OTHER]);
    expect(await list("nobody")).toEqual([]);
  });

  it("treats a search as plain text", async () => {
    expect(await list("%")).toEqual([]);
    expect(await list("' or true --")).toEqual([]);
  });

  it("sorts either way, with people who never signed in last", async () => {
    expect((await list("", "email", false)).map((row) => row.email)).toEqual(["Abdul.Rafe8311@gmail.com", "buyer@example.com", "other@example.com"]);
    expect((await list("", "email", true)).map((row) => row.id)).toEqual([OTHER, USER, ADMIN]);
    const active = await list("", "active", true);
    expect(active.at(-1)?.id).toBe(OTHER);
  });

  it("ignores a sort it doesn't know, rather than running it", async () => {
    await expect(list("", "created_at; drop table public.profiles")).resolves.toHaveLength(3);
    await expect(db.query("select count(*) from public.profiles")).resolves.toBeDefined();
  });

  it("pages, and reports the full count on every page", async () => {
    const page = await list("", "email", false, 2, 2);
    expect(page.map((row) => row.id)).toEqual([OTHER]);
    expect(Number(page[0].total_count)).toBe(3);
  });

  it("finds one user by id", async () => {
    const { rows } = await db.query<Row>("select * from public.admin_list_users('', 'joined', true, 1, 0, $1)", [USER]);
    expect(rows.map((row) => row.id)).toEqual([USER]);
  });
});

describe("the overview", () => {
  it("counts users by plan, this month's reports and their cost", async () => {
    const { rows } = await db.query<{ id: string }>("select id from public.reports limit 1");
    await db.query("insert into public.report_costs (report_id, apify_usd, runs) values ($1, 0.07, '[]')", [rows[0].id]);
    const { rows: overview } = await db.query<{ admin_overview: Record<string, number> }>("select public.admin_overview()");
    expect(overview[0].admin_overview).toMatchObject({ total_users: 3, free: 3, pro: 0, max: 0, reports_this_month: 1, apify_usd_this_month: 0.07 });
  });
});

describe("who may read it", () => {
  it.each(["select public.admin_overview()", "select * from public.admin_list_users('', 'joined', true, 25, 0)"])(
    "browsers can't run %s",
    async (sql) => {
      await expect(queryAs(ADMIN, sql)).rejects.toThrow("permission denied");
    },
  );
});

const call = async (sql: string, params: unknown[]) => (await db.query<Row>(sql, params)).rows[0];
const profile = async (id: string) => (await db.query<Row>("select * from public.profiles where id = $1", [id])).rows[0];
const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

describe("changing a plan by hand", () => {
  it("is refused for anyone who isn't an admin, and leaves no trace", async () => {
    await expect(db.query("select public.admin_set_plan($1, $1, 'max', null, 'gift')", [USER])).rejects.toThrow("Not an admin");
    await expect(db.query("select public.admin_reset_usage($1, $1, '')", [USER])).rejects.toThrow("Not an admin");
    await expect(db.query("select public.admin_add_reports($1, $1, 5, '')", [USER])).rejects.toThrow("Not an admin");
    expect((await profile(USER)).plan_override).toBeNull();
    expect((await db.query("select * from public.admin_audit_log")).rows).toEqual([]);
  });

  it("needs a note, a real plan and a future end date", async () => {
    await expect(db.query("select public.admin_set_plan($1, $2, 'pro', null, '  ')", [ADMIN, USER])).rejects.toThrow("Add a note");
    await expect(db.query("select public.admin_set_plan($1, $2, 'gold', null, 'x')", [ADMIN, USER])).rejects.toThrow("Choose Free, Pro or Max");
    await expect(db.query("select public.admin_set_plan($1, $2, 'pro', now() - interval '1 day', 'x')", [ADMIN, USER])).rejects.toThrow("future");
    await expect(db.query("select public.admin_set_plan($1, 'dddddddd-0000-4000-8000-000000000004', 'pro', null, 'x')", [ADMIN])).rejects.toThrow(
      "No such user",
    );
  });

  it("sets the override: the person gets that plan, Stripe's plan stays, and the audit row says before and after", async () => {
    await call("select public.admin_set_plan($1, $2, 'max', $3, ' a gift ')", [ADMIN, USER, tomorrow()]);
    expect(await profile(USER)).toMatchObject({ plan: "free", plan_override: "max", plan_override_note: "a gift" });
    expect((await call("select public.effective_plan(p) as plan from public.profiles p where id = $1", [USER])).plan).toBe("max");
    const audit = await call("select * from public.admin_audit_log where action = 'plan_override_set'", []);
    expect(audit).toMatchObject({ admin_id: ADMIN, target_user_id: USER, note: "a gift" });
    expect(audit.before).toMatchObject({ plan_override: null, effective_plan: "free" });
    expect(audit.after).toMatchObject({ plan_override: "max", effective_plan: "max" });
  });

  it("an override that has ended no longer counts", async () => {
    await db.query("update public.profiles set plan_override_until = now() - interval '1 minute' where id = $1", [USER]);
    expect((await call("select public.effective_plan(p) as plan from public.profiles p where id = $1", [USER])).plan).toBe("free");
    await db.query("update public.profiles set plan_override_until = null where id = $1", [USER]);
  });

  it("changes the limit: Max allows 50, Free allows 3, and an ended override goes back", async () => {
    await db.query("update public.profiles set reports_used = 20 where id = $1", [USER]);
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).not.toBeNull();
    await db.query("update public.profiles set plan_override = null where id = $1", [USER]);
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).toBeNull();
  });

  it("opens the paid sections and Price watch to the person, and closes them again", async () => {
    await db.query("update public.profiles set plan_override = 'max', reports_used = 0 where id = $1", [USER]);
    const { id: reportId } = await call("select public.start_report($1, 'ice roller') as id", [USER]);
    await db.query("select public.complete_report($1, 'GO', 80, '{}', '{}', '{}')", [reportId]);
    await db.query("insert into public.price_watches (report_id, product) values ($1, 'ice roller')", [reportId]);
    expect((await queryAs(USER, "select * from public.report_insights")).rows).toHaveLength(1);
    expect((await queryAs(USER, "select * from public.price_watches")).rows).toHaveLength(1);
    expect((await db.query("select * from public.due_price_watches(10)")).rows).toHaveLength(1);

    await db.query("update public.profiles set plan_override = null where id = $1", [USER]);
    expect((await queryAs(USER, "select * from public.report_insights")).rows).toEqual([]);
    expect((await queryAs(USER, "select * from public.price_watches")).rows).toEqual([]);
    expect((await db.query("select * from public.due_price_watches(10)")).rows).toEqual([]);
  });

  it("removing the override is logged too", async () => {
    await call("select public.admin_set_plan($1, $2, 'pro', null, 'trial')", [ADMIN, USER]);
    await call("select public.admin_set_plan($1, $2, null, null, '')", [ADMIN, USER]);
    expect((await profile(USER)).plan_override).toBeNull();
    const { rows } = await db.query<{ action: string }>("select action from public.admin_audit_log order by created_at, id");
    expect(rows.map((row) => row.action)).toEqual(expect.arrayContaining(["plan_override_set", "plan_override_cleared"]));
  });
});

describe("usage and extra reports", () => {
  it("reset sets the month's count to zero", async () => {
    await db.query("update public.profiles set reports_used = 3 where id = $1", [USER]);
    await call("select public.admin_reset_usage($1, $2, 'reset')", [ADMIN, USER]);
    expect((await profile(USER)).reports_used).toBe(0);
    expect((await call("select * from public.admin_audit_log where action = 'usage_reset'", [])).before).toMatchObject({ reports_used: 3 });
  });

  it("extra reports raise this month's limit, and end with the month", async () => {
    await db.query("update public.profiles set reports_used = 3, bonus_reports = 0 where id = $1", [USER]);
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).toBeNull();
    await call("select public.admin_add_reports($1, $2, 2, 'sorry')", [ADMIN, USER]);
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).not.toBeNull();
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).not.toBeNull();
    expect((await call("select public.start_report($1, 'ice roller') as id", [USER])).id).toBeNull();
    await db.query("update public.profiles set quota_resets_at = now() - interval '1 day' where id = $1", [USER]);
    await call("select public.start_report($1, 'ice roller') as id", [USER]);
    expect(await profile(USER)).toMatchObject({ bonus_reports: 0, reports_used: 1 });
  });

  it("takes a sensible number of reports", async () => {
    await expect(db.query("select public.admin_add_reports($1, $2, 0, '')", [ADMIN, USER])).rejects.toThrow("between 1 and 500");
    await expect(db.query("select public.admin_add_reports($1, $2, 501, '')", [ADMIN, USER])).rejects.toThrow("between 1 and 500");
  });
});

describe("the audit log", () => {
  it("lists every change newest first, with both emails and the note", async () => {
    await call("select public.admin_set_plan($1, $2, 'pro', null, 'Gift')", [ADMIN, USER]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await call("select public.admin_reset_usage($1, $2, 'Fresh start')", [ADMIN, USER]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await call("select public.admin_add_reports($1, $2, 5, 'Apology')", [ADMIN, USER]);
    const { rows } = await db.query<Row>("select * from public.admin_audit(50) where note in ('Gift', 'Fresh start', 'Apology')");
    expect(rows.map((r) => r.action)).toEqual(["reports_added", "usage_reset", "plan_override_set"]);
    expect(rows[0]).toMatchObject({ admin_email: "Abdul.Rafe8311@gmail.com", target_email: "buyer@example.com", note: "Apology" });
  });

  it("caps the list at the limit asked for", async () => {
    expect((await db.query("select * from public.admin_audit(2)")).rows).toHaveLength(2);
  });

  it("leaves no row when a change is refused", async () => {
    const before = (await db.query("select * from public.admin_audit(50)")).rows.length;
    await expect(db.query("select public.admin_reset_usage($1, $2, '')", [USER, OTHER])).rejects.toThrow("Not an admin");
    await expect(db.query("select public.admin_add_reports($1, $2, 0, 'x')", [ADMIN, USER])).rejects.toThrow();
    expect((await db.query("select * from public.admin_audit(50)")).rows).toHaveLength(before);
  });

  it("browsers can't read it through the function either", async () => {
    await expect(queryAs(ADMIN, "select * from public.admin_audit(50)")).rejects.toThrow("permission denied");
  });
});

describe("who may change things", () => {
  it.each(["admin_set_plan", "admin_reset_usage", "admin_add_reports"])("browsers can't run %s", async (name) => {
    const args = {
      admin_set_plan: `'${ADMIN}', '${USER}', 'max', null, 'x'`,
      admin_reset_usage: `'${ADMIN}', '${USER}', ''`,
      admin_add_reports: `'${ADMIN}', '${USER}', 5, ''`,
    };
    await expect(queryAs(ADMIN, `select public.${name}(${args[name as keyof typeof args]})`)).rejects.toThrow("permission denied");
  });

  it("nobody reads the audit table from a browser", async () => {
    await expect(queryAs(ADMIN, "select * from public.admin_audit_log")).rejects.toThrow("permission denied");
  });
});

describe("name and phone", () => {
  const signUp = async (id: string, meta: string) => {
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [id, `${id}@example.com`, meta]);
    return (await db.query<Row>("select full_name, phone from public.profiles where id = $1", [id])).rows[0];
  };

  it("sign-up details land on the profile", async () => {
    expect(await signUp("dddddddd-0000-4000-8000-000000000004", '{"full_name":"Ayesha Khan","phone":"+923001234567"}')).toEqual({
      full_name: "Ayesha Khan",
      phone: "+923001234567",
    });
  });

  it("Google's name is used, and no phone is fine", async () => {
    expect(await signUp("eeeeeeee-0000-4000-8000-000000000005", '{"name":"Omar Google"}')).toEqual({ full_name: "Omar Google", phone: null });
  });

  it("drops a phone that isn't international, and keeps names to 80 characters", async () => {
    const row = await signUp("ffffffff-0000-4000-8000-000000000006", `{"full_name":"${"x".repeat(100)}","phone":"0300 1234567"}`);
    expect(row.phone).toBeNull();
    expect(String(row.full_name)).toHaveLength(80);
  });

  it("two people can share a phone", async () => {
    await signUp("11111111-0000-4000-8000-000000000007", '{"phone":"+923009999999"}');
    await expect(signUp("22222222-0000-4000-8000-000000000008", '{"phone":"+923009999999"}')).resolves.toMatchObject({ phone: "+923009999999" });
  });

  it("browsers can't write either column", async () => {
    await expect(queryAs(USER, "update public.profiles set phone = '+923000000000'")).rejects.toThrow("permission denied");
  });

  it("the admin list shows name and phone, and can search by phone", async () => {
    const rows = (await db.query<Row>("select * from public.admin_list_users('923001234567', 'joined', true, 25, 0)")).rows;
    expect(rows).toMatchObject([{ name: "Ayesha Khan", phone: "+923001234567" }]);
  });
});

describe("the daily email limit", () => {
  beforeAll(async () => {
    await db.query("update public.profiles set plan = 'pro' where id in ($1, $2)", [USER, OTHER]);
  });
  const claim = (user: string, type: string, report: string | null, limit = 20) =>
    db.query<{ id: string | null }>("select public.claim_email_slot($1, $2, $3, $4) as id", [user, type, report, limit]);
  const reportFor = async (user: string) =>
    (await db.query<{ id: string }>("insert into public.reports (user_id, query) values ($1, 'ice roller') returning id", [user])).rows[0].id;

  it("lets someone send up to the limit in a day, then refuses", async () => {
    for (let sent = 0; sent < 3; sent++) await claim(USER, "manual", null, 3);
    await expect(claim(USER, "manual", null, 3)).rejects.toThrow("Email limit reached");
    expect((await db.query("select * from public.email_log where user_id = $1", [USER])).rows).toHaveLength(3);
  });

  it("counts each person separately", async () => {
    await expect(claim(OTHER, "manual", null, 3)).resolves.toBeDefined();
  });

  it("forgets emails older than 24 hours", async () => {
    await db.query("update public.email_log set created_at = now() - interval '25 hours' where user_id = $1", [USER]);
    await expect(claim(USER, "manual", null, 3)).resolves.toBeDefined();
  });

  it("emails a finished report automatically only once", async () => {
    const report = await reportFor(OTHER);
    expect((await claim(OTHER, "auto", report)).rows[0].id).toBeTruthy();
    expect((await claim(OTHER, "auto", report)).rows[0].id).toBeNull();
    expect((await claim(OTHER, "manual", report)).rows[0].id).toBeTruthy();
  });

  it("is closed to browsers, and so is the log", async () => {
    await expect(queryAs(USER, `select public.claim_email_slot('${USER}', 'manual', null, 20)`)).rejects.toThrow("permission denied");
    await expect(queryAs(USER, "select * from public.email_log")).rejects.toThrow("permission denied");
    await expect(queryAs(USER, "update public.profiles set email_reports = true")).rejects.toThrow("permission denied");
  });

  it("keeps the setting off by default", async () => {
    expect((await db.query("select email_reports from public.profiles where email_reports")).rows).toEqual([]);
  });
});
