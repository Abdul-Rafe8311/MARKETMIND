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
  /**
   * Called with every address before it is fetched, including each redirect, and throws to refuse it.
   * Redirects are followed by hand, so none can lead somewhere the guard hasn't seen.
   */
  guard?: (url: URL) => Promise<void>;
};

const MAX_REDIRECTS = 3;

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
  const response = await send(request);
  // The hostname only: query strings can hold API keys.
  if (!response.ok) throw new Error(`${new URL(request.url).hostname} responded ${response.status}`);
  return request.schema.parse(await response.json());
}

async function send(request: JsonRequest<unknown>): Promise<Response> {
  const { guard } = request;
  let url = new URL(request.url);
  for (let hop = 0; ; hop += 1) {
    if (guard) await guard(url);
    const response = await fetch(url, {
      method: request.method ?? "GET",
      headers: {
        accept: "application/json",
        ...(request.body !== undefined && { "content-type": "application/json" }),
        ...request.headers,
        ...(request.token && { authorization: `Bearer ${request.token}` }),
      },
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: AbortSignal.timeout(request.timeoutMs),
      redirect: guard ? "manual" : (request.redirect ?? "follow"),
      cache: "no-store",
    });
    const location = response.headers.get("location");
    if (!guard || response.status < 300 || response.status >= 400 || !location) return response;
    if (hop >= MAX_REDIRECTS) throw new Error(`${url.hostname} redirected too many times`);
    url = new URL(location, url);
  }
}
