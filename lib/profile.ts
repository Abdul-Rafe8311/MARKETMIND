import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createServerSupabase, getUser } from "./supabase/server";
import type { ProfileRow } from "./supabase/types";

/** The signed-in user's id, or to the login. Read once per request, however many components ask. */
export const requireUserId = cache(async (): Promise<string> => {
  const user = await getUser();
  if (!user) redirect("/login");
  return user.id;
});

/** Read once per request, however many components ask. */
export const requireProfile = cache(async (): Promise<ProfileRow> => {
  const id = await requireUserId();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", id).single();
  if (error) throw new Error(`Loading the profile failed: ${error.message}`);
  return data;
});
