import "server-only";
import { z } from "zod";
import { fetchJson } from "@/lib/http";
import { publicEnv } from "@/lib/public-env";

const settingsSchema = z.object({ external: z.object({ google: z.boolean() }) });

/** True when Google sign-in is turned on in Supabase. If it isn't, the button would open an error page. */
export async function isGoogleEnabled(): Promise<boolean> {
  try {
    const { external } = await fetchJson({
      url: `${publicEnv("NEXT_PUBLIC_SUPABASE_URL")}/auth/v1/settings`,
      headers: { apikey: publicEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") },
      schema: settingsSchema,
      timeoutMs: 3_000,
    });
    return external.google;
  } catch (error) {
    console.error("Checking Google sign-in failed:", error);
    return false;
  }
}
