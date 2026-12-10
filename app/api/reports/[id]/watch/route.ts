import { NextResponse } from "next/server";
import { z } from "zod";
import { recordPrices } from "@/agents/price-watch";
import { loadFullReport } from "@/lib/full-report";
import { includesPlan, MAX_WATCHES } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase, getUser } from "@/lib/supabase/server";

const bodySchema = z.object({ watching: z.boolean() });

type WatchRouteProps = { params: Promise<{ id: string }> };

/** Starts or stops watching a report's prices. */
export async function POST(request: Request, { params }: WatchRouteProps) {
  if (!(await getUser())) return refuse("Sign in to watch prices.", 401);
  if (!includesPlan((await requireProfile()).plan, "max")) return refuse("Price watch is part of Max.", 403);

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return refuse("That didn't work. Try again.", 400);

  const { id } = await params;
  const report = await loadFullReport(id);
  if (!report) return refuse("That report doesn't exist.", 404);

  if (body.data.watching && (await countWatches()) >= MAX_WATCHES) {
    return refuse(`You can watch ${MAX_WATCHES} products. Stop watching one first.`, 409);
  }
  const saved = body.data.watching ? await startWatching(id, report.result.product) : await stopWatching(id);
  return saved ? NextResponse.json(body.data) : refuse("That didn't save. Try again.", 500);
}

function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function countWatches(): Promise<number> {
  const { data } = await (await createServerSupabase()).from("price_watches").select("report_id");
  return data?.length ?? 0;
}

async function startWatching(reportId: string, product: string): Promise<boolean> {
  const { error } = await createAdminSupabase().from("price_watches").upsert({ report_id: reportId, product });
  if (error) return false;
  // The daily check covers it if this first one fails.
  await recordPrices(reportId, product).catch((cause) => console.error("First price check failed:", cause));
  return true;
}

async function stopWatching(reportId: string): Promise<boolean> {
  const { error } = await createAdminSupabase().from("price_watches").delete().eq("report_id", reportId);
  return !error;
}
