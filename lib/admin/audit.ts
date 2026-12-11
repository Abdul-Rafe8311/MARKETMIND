import "server-only";
import { z } from "zod";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import { formatDate } from "@/lib/utils";

export const AUDIT_SHOWN = 50;

const planSchema = z.enum(["free", "pro", "max"]);

const snapshotSchema = z.object({
  effective_plan: planSchema,
  plan_override: planSchema.nullable(),
  plan_override_until: z.string().nullable(),
  reports_used: z.number(),
  bonus_reports: z.number(),
});

const rowSchema = z.object({
  id: z.string(),
  admin_email: z.string().nullable(),
  target_user_id: z.string().nullable(),
  target_email: z.string().nullable(),
  action: z.enum(["plan_override_set", "plan_override_cleared", "usage_reset", "reports_added"]),
  before: snapshotSchema,
  after: snapshotSchema,
  note: z.string().nullable(),
  created_at: z.string(),
});

export type AuditEntry = {
  id: string;
  admin: string;
  userId: string | null;
  user: string;
  action: string;
  change: string;
  note: string | null;
  at: string;
};

const ACTIONS: Record<z.infer<typeof rowSchema>["action"], string> = {
  plan_override_set: "Plan set",
  plan_override_cleared: "Plan override removed",
  usage_reset: "Usage reset",
  reports_added: "Reports added",
};

type Row = z.infer<typeof rowSchema>;

/** What changed, in a sentence a person can check. */
export function describeChange({ action, before, after }: Pick<Row, "action" | "before" | "after">): string {
  switch (action) {
    case "plan_override_set": {
      const until = after.plan_override_until ? ` until ${formatDate(after.plan_override_until)}` : "";
      return `${PLANS[before.effective_plan].name} to ${PLANS[after.effective_plan].name}${until}`;
    }
    case "plan_override_cleared":
      return `${PLANS[before.effective_plan].name} to ${PLANS[after.effective_plan].name}, as Stripe says`;
    case "usage_reset":
      return `Used this month: ${before.reports_used} to ${after.reports_used}`;
    case "reports_added":
      return `Extra reports this month: ${before.bonus_reports} to ${after.bonus_reports}`;
  }
}

/** The latest changes, newest first. */
export async function loadAudit(limit = AUDIT_SHOWN): Promise<AuditEntry[]> {
  const { data, error } = await createAdminSupabase().rpc("admin_audit", { p_limit: limit });
  if (error) throw new Error(`Loading the audit log failed: ${error.message}`);
  return z
    .array(rowSchema)
    .parse(data)
    .map((row) => ({
      id: row.id,
      admin: row.admin_email ?? "Removed admin",
      userId: row.target_user_id,
      user: row.target_email ?? "Removed user",
      action: ACTIONS[row.action],
      change: describeChange(row),
      note: row.note,
      at: row.created_at,
    }));
}
