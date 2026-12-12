import { describe, expect, it } from "vitest";
import nextConfig, { CONTENT_SECURITY_POLICY } from "@/next.config";

async function headers(): Promise<Record<string, string>> {
  const rules = await nextConfig.headers?.();
  return Object.fromEntries((rules ?? []).flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])));
}

describe("security headers", () => {
  it("are sent on every page", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules?.map(({ source }) => source)).toEqual(["/:path*"]);
  });

  it("set the basics", async () => {
    expect(await headers()).toMatchObject({
      "Strict-Transport-Security": expect.stringMatching(/^max-age=\d{8,}/),
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": expect.stringContaining("camera=()"),
    });
  });

  it("only reports on the content policy, so nothing can be blocked by it yet", async () => {
    const sent = await headers();
    expect(sent["Content-Security-Policy-Report-Only"]).toBe(CONTENT_SECURITY_POLICY);
    expect(sent).not.toHaveProperty("Content-Security-Policy");
  });

  it("allows what the site really uses", () => {
    for (const source of ["https://*.supabase.co", "wss://*.supabase.co", "https://js.stripe.com", "https://accounts.google.com", "https://vercel.live"]) {
      expect(CONTENT_SECURITY_POLICY).toContain(source);
    }
    expect(CONTENT_SECURITY_POLICY).toContain("media-src 'self'");
  });
});
