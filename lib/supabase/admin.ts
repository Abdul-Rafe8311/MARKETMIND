import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";
import { publicEnv } from "@/lib/public-env";
import type { Database } from "./types";

/** Bypasses row-level security. Use only after checking who is asking. */
export function createAdminSupabase() {
  return createClient<Database>(publicEnv("NEXT_PUBLIC_SUPABASE_URL"), serverEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
