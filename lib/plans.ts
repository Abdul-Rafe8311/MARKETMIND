import type { Plan } from "./supabase/types";

export const PRO_PRICE_USD = 19;

// Enforced in the database by start_report(); these values are for display.
export const REPORT_LIMITS: Record<Plan, number> = { free: 1, pro: 30 };

export function reportsLeft(plan: Plan, used: number): number {
  return Math.max(0, REPORT_LIMITS[plan] - used);
}
