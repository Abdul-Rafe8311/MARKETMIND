import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createServerSupabase, getUser } from "./supabase/server";
import type { ProfileRow } from "./supabase/types";

/** Read once per request, however many components ask. */
export const requireProfile = cache(async (): Promise<ProfileRow> => {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error) throw new Error(`Loading the profile failed: ${error.message}`);
  return data;
});
