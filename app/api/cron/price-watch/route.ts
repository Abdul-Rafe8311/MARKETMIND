import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { checkDueWatches } from "@/agents/price-watch";
import { serverEnv } from "@/lib/env";

export const maxDuration = 300;

/** Vercel calls this once a day (see vercel.json), sending CRON_SECRET. */
export async function GET(request: Request) {
  if (!isAllowed(request.headers.get("authorization") ?? "")) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  return NextResponse.json(await checkDueWatches());
}

function isAllowed(header: string): boolean {
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${serverEnv("CRON_SECRET")}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
