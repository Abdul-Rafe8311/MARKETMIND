import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/paths";
import { clearSession, createServerSupabase } from "@/lib/supabase/server";

const NO_STORE = { headers: { "cache-control": "no-store" } };

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url), NO_STORE);
  }

  // Someone else may still be signed in here. Keeping them would open their account to whoever used this link.
  await clearSession("local");

  // A reset link that failed goes back to where a new one is asked for.
  const isReset = next === "/reset-password";
  const login = new URL(isReset ? "/forgot-password" : "/login", request.url);
  login.searchParams.set("error", "expired");
  if (!isReset) login.searchParams.set("next", next);
  return NextResponse.redirect(login, NO_STORE);
}
