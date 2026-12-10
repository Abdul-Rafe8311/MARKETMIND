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

const RETRY_DELAY_MS = 800;

/** True when the request never left this machine, so sending it again can't repeat its effect. */
function neverSent(error: unknown): boolean {
  const cause = error instanceof Error ? error.cause : null;
  return cause instanceof Error && "code" in cause && ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED"].includes(String(cause.code));
}

/** Fetches JSON with a hard time limit and checks its shape. Retries once if the network was down. */
export async function fetchJson<T>(request: JsonRequest<T>): Promise<T> {
  try {
    return await fetchOnce(request);
  } catch (error) {
    if (!neverSent(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return fetchOnce(request);
  }
}

async function fetchOnce<T>(request: JsonRequest<T>): Promise<T> {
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
