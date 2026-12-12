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

const BLOCKED_MESSAGES = {
  running: "You already have a report being researched. Wait for it to finish, then start the next one.",
  hourly: "You've started 10 reports in the last hour. Try again in a little while.",
} as const;

const startSchema = z.object({
  report_id: z.uuid().nullish(),
  blocked: z.enum(["running", "hourly"]).optional(),
});

function readStart(started: unknown): { reportId: string | null; blocked: keyof typeof BLOCKED_MESSAGES | null } {
  const { report_id, blocked } = startSchema.parse(started);
  return { reportId: report_id ?? null, blocked: blocked ?? null };
}

/** PostgREST's code for a function the database doesn't have yet, so the site keeps working until migration 0009 is run. */
const MISSING_FUNCTION = "PGRST202";

async function beginReport(admin: ReturnType<typeof createAdminSupabase>, userId: string, query: string) {
  const started = await admin.rpc("begin_report", { p_user_id: userId, p_query: query });
  if (started.error?.code !== MISSING_FUNCTION) return started;
  const { data, error } = await admin.rpc("start_report", { p_user_id: userId, p_query: query });
  return { data: { report_id: data }, error };
}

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
  const { data: started, error } = await beginReport(admin, user.id, query);
  if (error) {
    console.error("Starting a report failed:", error.message);
    return NextResponse.json({ error: "Research couldn't start. Try again." }, { status: 500 });
  }
  const { reportId, blocked } = readStart(started);
  if (blocked) return NextResponse.json({ error: BLOCKED_MESSAGES[blocked] }, { status: 429 });
  if (!reportId) {
    return NextResponse.json({ error: "You've used all your reports this month." }, { status: 402 });
  }

  revalidateTag(profileTag(user.id));
  after(() => runPipeline({ reportId, userId: user.id, query, plan: profile ? effectivePlan(profile) : "free" }));
  return NextResponse.json({ reportId }, { status: 201 });
}
