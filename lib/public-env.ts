// Next.js inlines NEXT_PUBLIC_ values only when they are referenced literally.
const values = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_STRIPE_PRICE_PRO: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO,
  NEXT_PUBLIC_STRIPE_PRICE_MAX: process.env.NEXT_PUBLIC_STRIPE_PRICE_MAX,
};

/** The live site's address. Empty when not set, and then links come back to the address the visitor is on. */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

/** Empty until it's set, so sign-in can fall back to Supabase's Google page. */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export function publicEnv(key: keyof typeof values): string {
  const value = values[key];
  if (!value) throw new Error(`Missing ${key}. Add it to .env (see .env.example).`);
  return value;
}
