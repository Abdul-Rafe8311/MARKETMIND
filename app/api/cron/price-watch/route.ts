import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { checkDueWatches } from "@/agents/price-watch";
import { serverEnv } from "@/lib/env";
import { purgeExpiredCache } from "@/lib/cache";
import { failStaleReports } from "@/lib/tasks";

export const maxDuration = 300;

/** Vercel calls this once a day (see vercel.json), sending CRON_SECRET. Checks watched prices and tidies up. */
export async function GET(request: Request) {
  if (!isAllowed(request.headers.get("authorization") ?? "")) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  // Housekeeping first, and never allowed to stop the price checks.
  const failedStale = await tidy("Failing stale reports", failStaleReports);
  const purgedCache = await tidy("Purging the cache", purgeExpiredCache);
  return NextResponse.json({ ...(await checkDueWatches()), failedStale, purgedCache });
}

async function tidy(task: string, run: () => Promise<number>): Promise<number> {
  try {
    return await run();
  } catch (error) {
    console.error(`${task} failed:`, error);
    return 0;
  }
}

function isAllowed(header: string): boolean {
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${serverEnv("CRON_SECRET")}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
