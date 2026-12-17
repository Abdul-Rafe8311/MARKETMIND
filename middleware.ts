// Sends signed-out visitors from private pages to the login page.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/public-env";
import type { Database } from "@/lib/supabase/types";

const PROTECTED = ["/dashboard", "/new", "/researching", "/report", "/reports", "/saved", "/trends", "/watch", "/subscription", "/settings", "/profile", "/account"];

/**
 * Refreshes the session and sends signed-out visitors from private pages to the login. Anyone but an admin gets a 404 on /admin.
 * It reads the session cookie rather than asking Supabase, which saves a round trip on every navigation.
 * That is only a shortcut for the redirect: every private page and API route confirms the user with Supabase itself,
 * and the database checks the token on every query.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    publicEnv("NEXT_PUBLIC_SUPABASE_URL"),
    publicEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getSession();
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (isProtected && !data.session) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login, { headers: { "cache-control": "no-store" } });
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // The database applies the visitor's own token here, so a made-up cookie finds no profile. The pages check again.
    const userId = data.session?.user.id;
    const { data: profile } = userId
      ? await supabase.from("profiles").select("is_admin").eq("id", userId).maybeSingle()
      : { data: null };
    if (!profile?.is_admin) return NextResponse.rewrite(new URL("/404", request.url), { status: 404, headers: { "cache-control": "no-store" } });
  }
  return response;
}

export const config = {
  // Static files never need a session; the Stripe webhook authenticates by signature.
  matcher: ["/((?!_next/static|_next/image|video/|.*\\.(?:mp4|jpg|vtt|webp|png|svg)$|api/stripe/webhook).*)"],
};
