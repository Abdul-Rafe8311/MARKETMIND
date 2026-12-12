/** The site's own address from NEXT_PUBLIC_APP_URL, such as https://marketmind.abdulrafe.tech, or null if it is missing or not an address. */
function configuredOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) return null;
  try {
    return new URL(configured).origin;
  } catch {
    return null;
  }
}

/**
 * The address links and payment returns should point at. It is the one set in NEXT_PUBLIC_APP_URL, so a request
 * can't steer them elsewhere with a forwarded-host or Origin header. Without it, the address the visitor used.
 */
export function requestOrigin(request: Request): string {
  const configured = configuredOrigin();
  if (configured) return configured;

  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  if (forwarded) {
    const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? "https";
    return `${protocol}://${forwarded}`;
  }
  return request.headers.get("origin") ?? new URL(request.url).origin;
}
