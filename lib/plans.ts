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

/** What one report may ask of the paid services. The only place these numbers live. */
export type DataLimits = {
  /** Tavily searches: stores, Reddit and review sites, in turn. */
  tavilySearches: number;
  /** Google Shopping queries through Serper. */
  serperQueries: number;
  amazonItems: number;
  tiktokVideos: number;
  /** Zero means AliExpress is not searched at all. */
  aliexpressItems: number;
};

export const DATA_LIMITS: Record<Plan, DataLimits> = {
  free: { tavilySearches: 3, serperQueries: 1, amazonItems: 5, tiktokVideos: 5, aliexpressItems: 0 },
  pro: { tavilySearches: 7, serperQueries: 2, amazonItems: 10, tiktokVideos: 10, aliexpressItems: 20 },
  max: { tavilySearches: 10, serperQueries: 4, amazonItems: 12, tiktokVideos: 12, aliexpressItems: 25 },
};

const RANK: Record<Plan, number> = { free: 0, pro: 1, max: 2 };

/** True when a plan includes everything in the one needed. */
export function includesPlan(plan: Plan, needed: Plan): boolean {
  return RANK[plan] >= RANK[needed];
}

type PlanFields = Pick<ProfileRow, "plan" | "plan_override" | "plan_override_until">;

/**
 * The plan someone gets right now: a manual override while it lasts, otherwise what Stripe says.
 * The database applies the same rule in effective_plan().
 */
export function effectivePlan({ plan, plan_override, plan_override_until }: PlanFields, now = Date.now()): Plan {
  const active = plan_override !== null && (plan_override_until === null || Date.parse(plan_override_until) > now);
  return active ? plan_override : plan;
}

/** Whether the plan was set by hand rather than bought, and until when. */
export function manualPlan(
  { plan_override, plan_override_until }: Pick<ProfileRow, "plan_override" | "plan_override_until">,
  now = Date.now(),
): { until: string | null } | null {
  const active = plan_override !== null && (plan_override_until === null || Date.parse(plan_override_until) > now);
  return active ? { until: plan_override_until } : null;
}

type Quota = Pick<ProfileRow, "plan" | "reports_used" | "bonus_reports" | "quota_resets_at">;

/** The most reports a month allows: the plan's, plus any the admin added. */
export const reportLimit = (plan: Plan, bonus = 0): number => PLANS[plan].reports + bonus;

/** What's been used this month. A finished month counts as nothing; the database resets it when the next report starts. */
export function reportsUsedNow({ reports_used, quota_resets_at }: Pick<ProfileRow, "reports_used" | "quota_resets_at">, now = Date.now()): number {
  return Date.parse(quota_resets_at) <= now ? 0 : reports_used;
}

/** This month's limit for a profile. Added reports end with the month, like the count. */
export function monthlyLimit({ plan, bonus_reports, quota_resets_at }: Quota, now = Date.now()): number {
  return reportLimit(plan, Date.parse(quota_resets_at) <= now ? 0 : bonus_reports);
}

/** Reports left this month. */
export function reportsLeft(quota: Quota, now = Date.now()): number {
  return Math.max(0, monthlyLimit(quota, now) - reportsUsedNow(quota, now));
}

/** The plan someone just paid for, while Stripe's webhook hasn't applied it yet. */
export function unlockingPlan(upgraded: string | undefined, current: Plan): PaidPlan | null {
  if (upgraded !== "pro" && upgraded !== "max") return null;
  return includesPlan(current, upgraded) ? null : upgraded;
}

export const nextPlan = (plan: Plan): PaidPlan => (plan === "free" ? "pro" : "max");

export const monthlyPrice = (plan: PaidPlan): string => `$${PLANS[plan].priceUsd} a month`;
