import type { User } from "@supabase/supabase-js";
import { z } from "zod";

const metadataSchema = z.object({
  display_name: z.string().optional().catch(undefined),
  full_name: z.string().optional().catch(undefined),
});

/** The name someone chose, or the one Google gave us. */
export function displayName(user: Pick<User, "user_metadata">): string {
  const { display_name, full_name } = metadataSchema.parse(user.user_metadata);
  return display_name ?? full_name ?? "";
}
