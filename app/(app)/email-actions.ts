"use server";

import { revalidateTag } from "next/cache";
import { includesPlan } from "@/lib/plans";
import { profileTag, requireProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** Turns "email me every new report" on or off, for the signed-in person only. */
export async function setEmailReportsAction(on: boolean): Promise<{ ok: boolean }> {
  const { id: userId, plan } = await requireProfile();
  // Email reports are part of Pro.
  if (!includesPlan(plan, "pro")) return { ok: false };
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
