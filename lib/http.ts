import "server-only";
import type { z } from "zod";

type JsonRequest<T> = {
  url: string;
  schema: z.ZodType<T>;
  timeoutMs: number;
  method?: "GET" | "POST";
  token?: string;
  headers?: Record<string, string>;
  body?: unknown;
  redirect?: RequestRedirect;
};

/** Fetches JSON with a hard time limit and checks its shape. */
export async function fetchJson<T>(request: JsonRequest<T>): Promise<T> {
  const response = await fetch(request.url, {
    method: request.method ?? "GET",
    headers: {
      accept: "application/json",
      ...(request.body !== undefined && { "content-type": "application/json" }),
      ...request.headers,
      ...(request.token && { authorization: `Bearer ${request.token}` }),
    },
    body: request.body === undefined ? undefined : JSON.stringify(request.body),
    signal: AbortSignal.timeout(request.timeoutMs),
    redirect: request.redirect ?? "follow",
    cache: "no-store",
  });
  // The hostname only: query strings can hold API keys.
  if (!response.ok) throw new Error(`${new URL(request.url).hostname} responded ${response.status}`);
  return request.schema.parse(await response.json());
}
