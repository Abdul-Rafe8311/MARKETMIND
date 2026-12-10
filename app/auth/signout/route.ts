import { NextResponse, type NextRequest } from "next/server";
import { clearSession } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  await clearSession("global");
  return NextResponse.redirect(new URL("/", request.url), { status: 303, headers: { "cache-control": "no-store" } });
}
