"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin/access";
import { addReports, AdminChangeError, resetUsage, setPlan } from "@/lib/admin/changes";

export type FormState = { status: "idle" | "done" | "error"; message: string };

const note = z.string().trim().max(500, "Keep the note under 500 characters.");
const userId = z.uuid();

const planSchema = z.object({
  userId,
  plan: z.enum(["free", "pro", "max", "none"]),
  until: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")]),
  note,
});
const usageSchema = z.object({ userId, note });
const reportsSchema = z.object({ userId, count: z.coerce.number().int("Use a whole number."), note });

/** Runs a change as the admin. Everyone else gets the 404 page before anything is read. */
async function run(change: (adminId: string) => Promise<string>): Promise<FormState> {
  const adminId = await requireAdmin();
  try {
    return { status: "done", message: await change(adminId) };
  } catch (error) {
    if (error instanceof AdminChangeError) return { status: "error", message: error.message };
    throw error;
  }
}

function read<T extends z.ZodType>(schema: T, formData: FormData): z.infer<T> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new AdminChangeError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  return parsed.data;
}

export async function setPlanAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return run(async (adminId) => {
    const { userId, plan, until, note } = read(planSchema, formData);
    const remove = plan === "none";
    await setPlan({ adminId, userId, plan: remove ? null : plan, until: !remove && until ? `${until}T23:59:59Z` : null, note });
    return remove ? "Override removed. The plan Stripe says applies again." : "Plan saved. It applies on their next page.";
  });
}

export async function resetUsageAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return run(async (adminId) => {
    await resetUsage({ adminId, ...read(usageSchema, formData) });
    return "This month's usage is back to zero.";
  });
}

export async function addReportsAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return run(async (adminId) => {
    const change = read(reportsSchema, formData);
    await addReports({ adminId, ...change });
    return `Added ${change.count} for this month.`;
  });
}
