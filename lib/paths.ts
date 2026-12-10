const BASE = "http://internal.invalid";

/** Returns a same-site path, or the dashboard if the target points anywhere else. */
export function safeNextPath(target: string | null | undefined): string {
  if (!target?.startsWith("/")) return "/dashboard";
  try {
    const url = new URL(target, BASE);
    return url.origin === BASE ? url.pathname + url.search : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

/** The product a visitor typed before signing in, if any. */
export function productFromPath(path: string): string | null {
  return new URL(path, BASE).searchParams.get("q");
}
