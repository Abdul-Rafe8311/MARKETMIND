import type { Plan, ProfileRow } from "./supabase/types";

/** How many products a Max user can watch. Each costs a search a day. */
export const MAX_WATCHES = 10;

export type PaidPlan = Exclude<Plan, "free">;

type PlanDetails = { name: string; priceUsd: number; reports: number };

// start_report() in the database enforces these report limits. Change both together.
export const PLANS: Record<Plan, PlanDetails> = {
  free: { name: "Free", priceUsd: 0, reports: 3 },
  pro: { name: "Pro", priceUsd: 10, reports: 20 },
  max: { name: "Max", priceUsd: 30, reports: 50 },
};

const RANK: Record<Plan, number> = { free: 0, pro: 1, max: 2 };

/** True when a plan includes everything in the one needed. */
export function includesPlan(plan: Plan, needed: Plan): boolean {
  return RANK[plan] >= RANK[needed];
}

type Quota = Pick<ProfileRow, "plan" | "reports_used" | "quota_resets_at">;

/** Reports left this month. The database resets the count when the next report starts. */
export function reportsLeft({ plan, reports_used, quota_resets_at }: Quota, now = Date.now()): number {
  const used = Date.parse(quota_resets_at) <= now ? 0 : reports_used;
  return Math.max(0, PLANS[plan].reports - used);
}

/** The plan someone just paid for, while Stripe's webhook hasn't applied it yet. */
export function unlockingPlan(upgraded: string | undefined, current: Plan): PaidPlan | null {
  if (upgraded !== "pro" && upgraded !== "max") return null;
  return includesPlan(current, upgraded) ? null : upgraded;
}

export const nextPlan = (plan: Plan): PaidPlan => (plan === "free" ? "pro" : "max");

export const monthlyPrice = (plan: PaidPlan): string => `$${PLANS[plan].priceUsd} a month`;
