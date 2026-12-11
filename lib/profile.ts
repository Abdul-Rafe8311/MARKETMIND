import "server-only";
import { redirect } from "next/navigation";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { effectivePlan } from "./plans";
import { createAdminSupabase } from "./supabase/admin";
import { getUser } from "./supabase/server";
import type { ProfileRow } from "./supabase/types";

/** The signed-in user's id, or to the login. Read once per request, however many components ask. */
export const requireUserId = cache(async (): Promise<string> => {
  const user = await getUser();
  if (!user) redirect("/login");
  return user.id;
});

/** How long a profile is reused. Quota is enforced in the database, so this only delays what the pages show. */
const PROFILE_SECONDS = 30;

export const profileTag = (userId: string): string => `profile-${userId}`;

/**
 * Each user's profile is kept apart: the id is in the cache key, and it comes from the signed-in user.
 * Anything that changes a profile should call revalidateTag(profileTag(id)).
 */
export function loadProfile(userId: string): Promise<ProfileRow> {
  return unstable_cache(
    async () => {
      const { data, error } = await createAdminSupabase().from("profiles").select("*").eq("id", userId).single();
      if (error) throw new Error(`Loading the profile failed: ${error.message}`);
      return data;
    },
    ["profile", userId],
    { revalidate: PROFILE_SECONDS, tags: [profileTag(userId)] },
  )();
}

/** Read once per request, however many components ask. */
export const requireProfile = cache(async (): Promise<ProfileRow> => {
  const profile = await loadProfile(await requireUserId());
  // Every page sees the plan the person gets, which an admin's override may change. Checked on each read, so an end date holds.
  return { ...profile, plan: effectivePlan(profile) };
});

/** Whether to show the Admin link. A convenience only: the admin pages check the database themselves. */
export async function showAdminLink(userId: string): Promise<boolean> {
  try {
    return (await loadProfile(userId)).is_admin;
  } catch {
    return false;
  }
}
