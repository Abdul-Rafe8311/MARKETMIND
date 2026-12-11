"use server";

import { revalidateTag } from "next/cache";
import { checkPhone } from "@/lib/phone";
import { profileTag, requireUserId } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

export type PhoneFormState = { saved: boolean; error: string | null };

/** Saves the phone for the signed-in person only: the id comes from their session, never from the form. */
export async function savePhoneAction(_previous: PhoneFormState, formData: FormData): Promise<PhoneFormState> {
  const userId = await requireUserId();
  const phone = checkPhone(String(formData.get("country") ?? ""), String(formData.get("phone") ?? ""));
  if (!phone.ok) return { saved: false, error: phone.error };

  const { error } = await createAdminSupabase().from("profiles").update({ phone: phone.value }).eq("id", userId);
  if (error) {
    console.error("Saving the phone failed:", error.message);
    return { saved: false, error: "That didn't save. Try again." };
  }
  revalidateTag(profileTag(userId));
  return { saved: true, error: null };
}

/** "Not now" is remembered, so the question is asked once. */
export async function skipPhoneAction(): Promise<void> {
  const userId = await requireUserId();
  const { error } = await createAdminSupabase().from("profiles").update({ phone_prompt_skipped: true }).eq("id", userId);
  if (error) console.error("Remembering the skip failed:", error.message);
  revalidateTag(profileTag(userId));
}
