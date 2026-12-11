import "server-only";
import { z } from "zod";
import { monthlyLimit, reportsUsedNow } from "@/lib/plans";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const PAGE_SIZE = 25;

export const SORTS = ["email", "plan", "used", "reports", "joined", "active"] as const;
export type Sort = (typeof SORTS)[number];

const planSchema = z.enum(["free", "pro", "max"]);

const rowSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  provider: z.string().nullable(),
  plan: planSchema,
  plan_override: planSchema.nullable(),
  plan_override_until: z.string().nullable(),
  plan_override_note: z.string().nullable(),
  effective_plan: planSchema,
  reports_used: z.number(),
  bonus_reports: z.number(),
  quota_resets_at: z.string(),
  stripe_customer_id: z.string().nullable(),
  total_reports: z.number(),
  created_at: z.string(),
  last_sign_in_at: z.string().nullable(),
  is_admin: z.boolean(),
  total_count: z.number(),
});

export type AdminUser = {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  signIn: "Google" | "Email link";
  plan: z.infer<typeof planSchema>;
  /** What Stripe says, which an override may sit on top of. */
  stripePlan: z.infer<typeof planSchema>;
  override: { plan: z.infer<typeof planSchema>; until: string | null; note: string | null } | null;
  usedThisMonth: number;
  limitThisMonth: number;
  bonusThisMonth: number;
  totalReports: number;
  joined: string;
  lastActive: string | null;
  isAdmin: boolean;
  stripeCustomerId: string | null;
};

function toUser(row: z.infer<typeof rowSchema>): AdminUser {
  const quota = { plan: row.effective_plan, reports_used: row.reports_used, bonus_reports: row.bonus_reports, quota_resets_at: row.quota_resets_at };
  const monthOver = Date.parse(row.quota_resets_at) <= Date.now();
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    signIn: row.provider === "google" ? "Google" : "Email link",
    plan: row.effective_plan,
    stripePlan: row.plan,
    override: row.plan_override_until === null || Date.parse(row.plan_override_until) > Date.now() ? overrideOf(row) : null,
    usedThisMonth: reportsUsedNow(quota),
    limitThisMonth: monthlyLimit(quota),
    bonusThisMonth: monthOver ? 0 : row.bonus_reports,
    totalReports: row.total_reports,
    joined: row.created_at,
    lastActive: row.last_sign_in_at,
    isAdmin: row.is_admin,
    stripeCustomerId: row.stripe_customer_id,
  };
}

function overrideOf(row: z.infer<typeof rowSchema>): AdminUser["override"] {
  return row.plan_override ? { plan: row.plan_override, until: row.plan_override_until, note: row.plan_override_note } : null;
}

export type UserQuery = { search: string; sort: Sort; desc: boolean; page: number };

export async function listUsers({ search, sort, desc, page }: UserQuery): Promise<{ users: AdminUser[]; total: number }> {
  const { data, error } = await createAdminSupabase().rpc("admin_list_users", {
    p_search: search,
    p_sort: sort,
    p_desc: desc,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(`Listing users failed: ${error.message}`);
  const rows = z.array(rowSchema).parse(data);
  return { users: rows.map(toUser), total: rows[0]?.total_count ?? 0 };
}

/** Rows from admin_list_users, checked and made friendly. */
export function parseUsers(data: unknown): AdminUser[] {
  return z.array(rowSchema).parse(data).map(toUser);
}

const overviewSchema = z.object({
  total_users: z.number(),
  free: z.number(),
  pro: z.number(),
  max: z.number(),
  reports_this_month: z.number(),
  apify_usd_this_month: z.number(),
});

export type Overview = z.infer<typeof overviewSchema>;

export async function loadOverview(): Promise<Overview> {
  const { data, error } = await createAdminSupabase().rpc("admin_overview");
  if (error) throw new Error(`Loading the overview failed: ${error.message}`);
  return overviewSchema.parse(data);
}
