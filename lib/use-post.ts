"use client";

import { useEffect, useState } from "react";

type PostResult<T> = { ok: true; data: T } | { ok: false; status: number };

/**
 * Posts JSON to one of our routes and tracks whether it's busy. It stays busy after
 * success, because most callers then leave the page. Pass `reusable` for those that don't.
 */
export function usePost<T>(url: string, { reusable = false } = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The back button can restore the page exactly as it was left: busy, with its button disabled.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => event.persisted && setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function post(body: object = {}): Promise<PostResult<T>> {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (response.ok) {
        if (reusable) setBusy(false);
        return { ok: true, data: json as T };
      }
      setError(json.error ?? "Something went wrong. Try again.");
      setBusy(false);
      return { ok: false, status: response.status };
    } catch {
      setError("Couldn't reach MarketMind. Check your connection and try again.");
      setBusy(false);
      return { ok: false, status: 0 };
    }
  }

  return { post, busy, error };
}
