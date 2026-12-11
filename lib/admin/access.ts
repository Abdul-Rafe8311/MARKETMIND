import "server-only";
import { notFound } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";

/** Reads the flag from the database, fresh every time. Nothing the browser sends is trusted. */
export async function isAdminUser(userId: string): Promise<boolean> {
  const { data } = await createAdminSupabase().from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return data?.is_admin === true;
}

/** The signed-in admin's id. Anyone else gets the 404 page, so the panel doesn't announce itself. */
export async function requireAdmin(): Promise<string> {
  const user = await getUser();
  if (!user || !(await isAdminUser(user.id))) notFound();
  return user.id;
}
