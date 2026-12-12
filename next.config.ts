// Next.js build and runtime settings.
import type { NextConfig } from "next";

const SUPABASE = "https://*.supabase.co";
const STRIPE = "https://js.stripe.com https://checkout.stripe.com https://api.stripe.com";
const GOOGLE_SIGN_IN = "https://accounts.google.com";
const VERCEL = "https://vercel.live https://va.vercel-scripts.com";

/**
 * What the site loads from, written down so a browser can report anything else. Report-only: it logs breaches
 * in the console and blocks nothing. Scripts and styles still allow inline code, which Next.js needs for now.
 * Product pictures come from any store, so images may come from any https address.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE_SIGN_IN} ${STRIPE} ${VERCEL}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE_SIGN_IN}`,
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${SUPABASE} wss://*.supabase.co ${STRIPE} ${GOOGLE_SIGN_IN} ${VERCEL}`,
  `frame-src ${GOOGLE_SIGN_IN} ${STRIPE} ${VERCEL}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
  "object-src 'none'",
].join("; ");

export const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Content-Security-Policy-Report-Only", value: CONTENT_SECURITY_POLICY },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    // Loaded by path, or through a dynamic require, so the file tracer can't find them on its own.
    "/api/reports/[id]/pdf": ["./fonts/**/*", "./node_modules/pdfkit/js/standard-fonts/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;

