import "server-only";

type ServerKey =
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "SERPER_API_KEY"
  | "TAVILY_API_KEY"
  | "APIFY_TOKEN"
  | "STRIPE_SECRET_KEY"
  | "STRIPE_WEBHOOK_SECRET"
  | "CRON_SECRET"
  | "RESEND_API_KEY"
  | "EMAIL_FROM";

export function serverEnv(key: ServerKey): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing ${key}. Add it to .env (see .env.example).`);
  return value;
}

/** For settings that switch a feature on: missing means the feature is off, not broken. */
export function optionalServerEnv(key: ServerKey): string | null {
  return process.env[key] || null;
}
