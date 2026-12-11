"use server";

import { revalidateTag } from "next/cache";
import { profileTag, requireUserId } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** Turns "email me every new report" on or off, for the signed-in person only. */
export async function setEmailReportsAction(on: boolean): Promise<{ ok: boolean }> {
  const userId = await requireUserId();
  const { error } = await createAdminSupabase()
    .from("profiles")
    .update({ email_reports: on === true })
    .eq("id", userId);
  if (error) {
    console.error("Saving the email setting failed:", error.message);
    return { ok: false };
  }
  revalidateTag(profileTag(userId));
  return { ok: true };
}
