// Runs once when the server starts.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { envWarnings } = await import("./lib/env-check");
  // Warns only: a setting that is missing today must not stop the site from starting.
  for (const warning of envWarnings(process.env)) console.warn(warning);
}

