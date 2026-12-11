/**
 * The address the visitor used, such as https://marketmind.abdulrafe.tech. Read from the request, so one
 * deployment works on every domain it's served from.
 */
export function requestOrigin(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  if (forwarded) {
    const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? "https";
    return `${protocol}://${forwarded}`;
  }
  return request.headers.get("origin") ?? new URL(request.url).origin;
}
