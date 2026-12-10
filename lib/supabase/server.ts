import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { publicEnv } from "@/lib/public-env";
import type { Database } from "./types";

/** Acts as the signed-in user: row-level security applies. */
export async function createServerSupabase() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    publicEnv("NEXT_PUBLIC_SUPABASE_URL"),
    publicEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server components cannot set cookies; middleware refreshes the session instead.
          }
        },
      },
    },
  );
}

/** Signs out and drops every session cookie, even if Supabase can't be reached. */
export async function clearSession(scope: "global" | "local"): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signOut({ scope });
  if (error) console.error("Ending the session failed:", error.message);

  const cookieStore = await cookies();
  cookieStore
    .getAll()
    .filter(({ name }) => name.startsWith("sb-"))
    .forEach(({ name }) => cookieStore.delete(name));
}

export const getUser = cache(async () => {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user;
});
