import "server-only";
import { createHash } from "node:crypto";
import type { z } from "zod";
import { withFixture } from "./fixtures";
import { createAdminSupabase } from "./supabase/admin";
import type { Json } from "./supabase/types";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

type CachedList<T> = {
  source: string;
  input: Json;
  /** Names the saved file used in mock mode. */
  fixture?: string;
  schema: z.ZodType<T>;
  fetcher: () => Promise<T[]>;
};

/** One cache entry for "Ice Roller!", "ice  roller" and the like. */
export function normaliseQuery(query: string): string {
  return query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** A list from one outside service, saved for a week to spare its credits. */
export function cachedList<T extends Json>(request: CachedList<T>): Promise<T[]> {
  return withFixture({
    name: request.fixture ?? request.source,
    schema: request.schema.array(),
    live: () => storedOrFresh(request),
  });
}

/**
 * Returns a stored list for this source and input, or fetches and stores it.
 * Empty lists are not stored, and cache trouble never fails the caller.
 */
async function storedOrFresh<T extends Json>({ source, input, schema, fetcher }: CachedList<T>): Promise<T[]> {
  const key = `${source}:${createHash("sha256").update(JSON.stringify(input)).digest("hex")}`;

  const stored = await readCache(key, schema);
  if (stored) return stored;

  const fresh = await fetcher();
  if (fresh.length > 0) await writeCache(key, source, fresh);
  return fresh;
}

async function readCache<T>(key: string, schema: z.ZodType<T>): Promise<T[] | null> {
  const { data } = await createAdminSupabase()
    .from("cache")
    .select("data")
    .eq("key", key)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  const parsed = schema.array().safeParse(data?.data);
  return parsed.success ? parsed.data : null;
}

async function writeCache(key: string, source: string, data: Json): Promise<void> {
  const expires_at = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();
  const { error } = await createAdminSupabase().from("cache").upsert({ key, source, data, expires_at });
  if (error) console.error(`Cache write failed for ${source}:`, error.message);
}

/** Deletes cache rows past their expiry, and nothing else. Returns how many went. */
export async function purgeExpiredCache(): Promise<number> {
  const { data, error } = await createAdminSupabase().from("cache").delete().lt("expires_at", new Date().toISOString()).select("key");
  if (error) throw new Error(`Purging the cache failed: ${error.message}`);
  return data.length;
}
