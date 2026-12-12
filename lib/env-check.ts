/** Every setting the live site needs. The ones that only switch a feature on (email, Google sign-in) are left out: without them that feature is simply off. */
export const REQUIRED_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GROQ_API_KEY",
  "SERPER_API_KEY",
  "TAVILY_API_KEY",
  "APIFY_TOKEN",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PRICE_PRO",
  "NEXT_PUBLIC_STRIPE_PRICE_MAX",
  "CRON_SECRET",
] as const;

type Env = Record<string, string | undefined>;

/** Names of the required settings that are missing or empty. Only names, never values. */
export function missingEnv(env: Env): string[] {
  return REQUIRED_ENV.filter((key) => !env[key]?.trim());
}

/** What to tell the logs about the settings, once, when the server starts. Empty when all is well. */
export function envWarnings(env: Env): string[] {
  const missing = missingEnv(env);
  return [
    ...(missing.length > 0 ? [`Missing settings: ${missing.join(", ")}. Features that need them will fail. See .env.example.`] : []),
    ...(env.MOCK_MODE === "true" && env.VERCEL_ENV === "production" ? ["MOCK_MODE is on, but it is ignored in production."] : []),
  ];
}
