/** The list a settled search returned, or an empty one if it failed. */
export function valueOr<T>(result: PromiseSettledResult<T[]>): T[] {
  return result.status === "fulfilled" ? result.value : [];
}

/** The lists of several searches joined into one. Throws only when every search failed, so one bad query costs nothing. */
export async function settleAll<T>(searches: Promise<T[]>[]): Promise<T[]> {
  const results = await Promise.allSettled(searches);
  const failure = results.find((result) => result.status === "rejected");
  if (failure && results.every((result) => result.status === "rejected")) throw failure.reason;
  return results.flatMap(valueOr);
}
