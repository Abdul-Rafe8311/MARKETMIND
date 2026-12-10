import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase, getUser } from "./supabase/server";
import type { ProfileRow } from "./supabase/types";

export async function requireProfile(): Promise<ProfileRow> {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error) throw new Error(`Loading the profile failed: ${error.message}`);
  return data;
}
