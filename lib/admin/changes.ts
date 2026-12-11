import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { notFound } from "next/navigation";
import { profileTag } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Plan } from "@/lib/supabase/types";

/** A problem the admin can fix and should read, such as a missing note. */
export class AdminChangeError extends Error {}

const INVALID_INPUT = "22023";
const NO_SUCH_USER = "P0002";
const NOT_ADMIN = "42501";

type DatabaseError = { code?: string; message: string };

/** Only the database's own plain messages reach the screen. Anything else is logged and kept off it. */
function fail({ code, message }: DatabaseError): never {
  if (code === NOT_ADMIN) notFound();
  if (code === INVALID_INPUT || code === NO_SUCH_USER) throw new AdminChangeError(message);
  console.error("An admin change failed:", message);
  throw new AdminChangeError("That didn't save. Try again.");
}

/** The user sees the change on their next page: their cached profile is dropped, and the admin pages redraw. */
function refresh(userId: string): void {
  revalidateTag(profileTag(userId));
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/audit");
}

type Change = { adminId: string; userId: string };

/** A null plan removes the override. */
export async function setPlan({
  adminId,
  userId,
  plan,
  until,
  note,
}: Change & { plan: Plan | null; until: string | null; note: string }): Promise<void> {
  const { error } = await createAdminSupabase().rpc("admin_set_plan", {
    p_admin: adminId,
    p_user: userId,
    p_plan: plan,
    p_until: until,
    p_note: note,
  });
  if (error) fail(error);
  refresh(userId);
}

export async function resetUsage({ adminId, userId, note }: Change & { note: string }): Promise<void> {
  const { error } = await createAdminSupabase().rpc("admin_reset_usage", { p_admin: adminId, p_user: userId, p_note: note });
  if (error) fail(error);
  refresh(userId);
}

export async function addReports({ adminId, userId, count, note }: Change & { count: number; note: string }): Promise<void> {
  const { error } = await createAdminSupabase().rpc("admin_add_reports", { p_admin: adminId, p_user: userId, p_count: count, p_note: note });
  if (error) fail(error);
  refresh(userId);
}
