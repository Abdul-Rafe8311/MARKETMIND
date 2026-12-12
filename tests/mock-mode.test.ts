import { DATA_LIMITS } from "@/lib/plans";
import { countryOf } from "@/lib/countries";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Scan } from "@/lib/schemas/report";

beforeAll(() => vi.stubEnv("MOCK_MODE", "true"));

describe("a whole report in mock mode", () => {
  it("runs every agent on saved results", { timeout: 60_000 }, async () => {
    // Imported late, because mock mode is read when the module loads.
    const { runSearch } = await import("@/agents/search");
    const { runCompetitors } = await import("@/agents/competitors");
    const { runReviews } = await import("@/agents/reviews");
    const { runStrategist } = await import("@/agents/strategist");
    const liveFetch = vi.spyOn(globalThis, "fetch");

    const updates: Scan[][] = [];
    const search = await runSearch("posture corrector", {
      limits: DATA_LIMITS.max,
      country: countryOf("WW"),
      onProduct: () => {},
      onScan: (scans) => updates.push(scans),
      onCost: () => {},
    });
    const rivals = await runCompetitors(search);
    const voice = await runReviews(search.product, DATA_LIMITS.max.tavilySearches);
    const decision = await runStrategist({ search, rivals, voice, currency: "USD" });

    expect(updates[0].every((scan) => scan.status === "scanning")).toBe(true);
    expect(updates.at(-1)?.some((scan) => scan.status === "scanning")).toBe(false);
    expect(search.notes).toEqual([]);
    expect(rivals.competitors).toHaveLength(10);
    expect(voice.complaints.some((complaint) => complaint.quote)).toBe(true);
    expect(decision.margin?.profit).toBeGreaterThan(0);
    expect(liveFetch).not.toHaveBeenCalled();
  });
});
