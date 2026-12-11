import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabase: () => ({}) }));
vi.mock("@/lib/serper", () => ({ searchGoogleShoppingNow: vi.fn() }));
vi.mock("@/agents/competitors", () => ({ dedupe: vi.fn(), keepRelevant: vi.fn(), measureMarket: vi.fn() }));
vi.mock("@/lib/email/report-email", () => ({ sendReportEmail: vi.fn() }));

describe("describeAlert", () => {
  it("says nothing for a first check or a small move", async () => {
    const { describeAlert } = await import("@/agents/price-watch");
    expect(describeAlert(null, 20)).toBeNull();
    expect(describeAlert(20, 20.5)).toBeNull();
    expect(describeAlert(20, 19.1)).toBeNull();
  });

  it("describes a move of 5% or more, either way", async () => {
    const { describeAlert } = await import("@/agents/price-watch");
    expect(describeAlert(20, 21)).toBe("The typical price went up from $20.00 to $21.00.");
    expect(describeAlert(20, 18)).toBe("The typical price went down from $20.00 to $18.00.");
  });
});
