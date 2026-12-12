import { describe, expect, it } from "vitest";
import { valueOr } from "@/lib/settled";

describe("a settled search", () => {
  it("gives its list when it worked", async () => {
    expect(valueOr((await Promise.allSettled([Promise.resolve([1, 2])]))[0])).toEqual([1, 2]);
  });

  it("gives an empty list when it failed", async () => {
    expect(valueOr((await Promise.allSettled([Promise.reject(new Error("down"))]))[0])).toEqual([]);
  });
});
