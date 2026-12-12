/** The list a settled search returned, or an empty one if it failed. */
export function valueOr<T>(result: PromiseSettledResult<T[]>): T[] {
  return result.status === "fulfilled" ? result.value : [];
}
