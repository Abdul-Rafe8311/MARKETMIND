import type { Plan } from "./supabase/types";

/** How many products a Max user can watch. Each costs a search a day. */
export const MAX_WATCHES = 10;

export type PaidPlan = Exclude<Plan, "free">;

type PlanDetails = { name: string; priceUsd: number; reports: number };

// start_report() in the database enforces these report limits. Change both together.
export const PLANS: Record<Plan, PlanDetails> = {
  free: { name: "Free", priceUsd: 0, reports: 1 },
  pro: { name: "Pro", priceUsd: 10, reports: 20 },
  max: { name: "Max", priceUsd: 30, reports: 100 },
};

const RANK: Record<Plan, number> = { free: 0, pro: 1, max: 2 };

/** True when a plan includes everything in the one needed. */
export function includesPlan(plan: Plan, needed: Plan): boolean {
  return RANK[plan] >= RANK[needed];
}

export function reportsLeft(plan: Plan, used: number): number {
  return Math.max(0, PLANS[plan].reports - used);
}

/** The plan someone just paid for, while Stripe's webhook hasn't applied it yet. */
export function unlockingPlan(upgraded: string | undefined, current: Plan): PaidPlan | null {
  if (upgraded !== "pro" && upgraded !== "max") return null;
  return includesPlan(current, upgraded) ? null : upgraded;
}

export const monthlyPrice = (plan: PaidPlan): string => `$${PLANS[plan].priceUsd} a month`;
