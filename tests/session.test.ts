import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
const auth = vi.hoisted(() => ({ signOut: vi.fn(), exchangeCodeForSession: vi.fn() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    delete: (name: string) => jar.delete(name),
  }),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth }) }));
vi.mock("@/lib/public-env", () => ({ publicEnv: () => "test" }));

import { GET as callback } from "@/app/auth/callback/route";
import { POST as signOut } from "@/app/auth/signout/route";

const SITE = "https://marketmind.test";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  jar.clear();
  // User A is signed in. Long sessions are split over several cookies.
  jar.set("sb-test-auth-token.0", "user-a").set("sb-test-auth-token.1", "user-a").set("theme", "kept");
  auth.signOut.mockResolvedValue({ error: null });
});

describe("signing out", () => {
  it.each([
    ["normally", null],
    ["when Supabase can't be reached", new Error("offline")],
  ])("clears every session cookie and goes home, %s", async (_case, error) => {
    auth.signOut.mockResolvedValue({ error });
    const response = await signOut(new NextRequest(`${SITE}/auth/signout`, { method: "POST" }));
    expect([...jar.keys()]).toEqual(["theme"]);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${SITE}/`);
  });
});

describe("a sign-in link", () => {
  it.each(["?code=bad", "?error=access_denied", ""])("that fails (%s) never leaves the last user signed in", async (query) => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: new Error("bad link") });
    const response = await callback(new NextRequest(`${SITE}/auth/callback${query}`));
    expect([...jar.keys()]).toEqual(["theme"]);
    expect(response.headers.get("location")).toBe(`${SITE}/login?error=expired&next=%2Fdashboard`);
  });

  it("that works keeps the new session", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: null });
    const response = await callback(new NextRequest(`${SITE}/auth/callback?code=good`));
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(`${SITE}/dashboard`);
  });
});
