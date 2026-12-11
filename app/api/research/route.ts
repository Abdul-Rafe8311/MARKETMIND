import { revalidateTag } from "next/cache";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { runPipeline } from "@/agents/pipeline";
import { effectivePlan } from "@/lib/plans";
import { profileTag } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";

export const maxDuration = 300;

const bodySchema = z.object({ query: z.string().trim().min(2).max(500) });

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to start research." }, { status: 401 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Enter a product name or paste a link." }, { status: 400 });
  }
  const { query } = body.data;

  const admin = createAdminSupabase();
  const { data: profile } = await admin.from("profiles").select("plan, plan_override, plan_override_until").eq("id", user.id).maybeSingle();
  const { data: reportId, error } = await admin.rpc("start_report", {
    p_user_id: user.id,
    p_query: query,
  });
  if (error) {
    console.error("Starting a report failed:", error.message);
    return NextResponse.json({ error: "Research couldn't start. Try again." }, { status: 500 });
  }
  if (!reportId) {
    return NextResponse.json({ error: "You've used all your reports this month." }, { status: 402 });
  }

  revalidateTag(profileTag(user.id));
  after(() => runPipeline({ reportId, userId: user.id, query, plan: profile ? effectivePlan(profile) : "free" }));
  return NextResponse.json({ reportId }, { status: 201 });
}
