import { NextResponse } from "next/server";
import { z } from "zod";
import { includesPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { findCompetitor } from "@/lib/saved";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";

const bodySchema = z.discriminatedUnion("save", [
  z.object({ save: z.literal(true), link: z.string(), reportId: z.uuid() }),
  z.object({ save: z.literal(false), link: z.string() }),
]);

/** Saves or removes a competitor. */
export async function POST(request: Request) {
  if (!(await getUser())) return refuse("Sign in to save competitors.", 401);
  const { id: userId, plan } = await requireProfile();
  if (!includesPlan(plan, "pro")) return refuse("Saving competitors is part of Pro.", 403);

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return refuse("That didn't work. Try again.", 400);

  const { data } = body;
  if (!data.save) return answer(await remove(userId, data.link), false);

  // Copied from the report on our side, so nobody can save something made up.
  const competitor = await findCompetitor(userId, data.reportId, data.link);
  if (!competitor) return refuse("That competitor isn't in this report.", 404);

  const { error } = await createAdminSupabase()
    .from("saved_competitors")
    .upsert({ user_id: userId, report_id: data.reportId, link: data.link, competitor }, { onConflict: "user_id,link" });
  return answer(error, true);
}

async function remove(userId: string, link: string) {
  const { error } = await createAdminSupabase().from("saved_competitors").delete().eq("user_id", userId).eq("link", link);
  return error;
}

function answer(error: { message: string } | null, saved: boolean) {
  if (!error) return NextResponse.json({ saved });
  console.error("Changing a saved competitor failed:", error.message);
  return refuse("That didn't save. Try again.", 500);
}

function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}
