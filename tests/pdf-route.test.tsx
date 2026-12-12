import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({ userId: "u1" as string | null, plan: "max" as "free" | "pro" | "max", tables: {} as Record<string, Row[]> }));

/** Rows come back only when every eq filter matches, like the database's own rules would allow. */
function table(name: string) {
  const filters: [string, unknown][] = [];
  const builder = {
    select: () => builder,
    eq: (column: string, value: unknown) => (filters.push([column, value]), builder),
    maybeSingle: async () => ({ data: (state.tables[name] ?? []).find((row) => filters.every(([c, v]) => row[c] === v)) ?? null, error: null }),
  };
  return builder;
}

vi.mock("@/lib/supabase/server", () => ({
  getUser: async () => (state.userId ? { id: state.userId } : null),
  createServerSupabase: async () => ({ from: table }),
}));
vi.mock("@/lib/rates", async () => ({ getRates: async () => (await import("@/lib/currency")).MOCK_RATES }));
vi.mock("@/lib/profile", () => ({ requireProfile: async () => ({ id: state.userId, plan: state.plan }) }));

const MINE = "11111111-1111-4111-8111-111111111111";
const THEIRS = "22222222-2222-4222-8222-222222222222";
const result = {
  product: "Ice roller (Pro)",
  market: { competitorCount: 3, minPrice: 9, medianPrice: 15, maxPrice: 30, reviewVolume: 100 },
  competitors: [
    {
      name: "Rival",
      store: "Amazon",
      price: 12,
      rating: 4,
      reviewCount: 10,
      link: "https://example.com/r",
      marketplace: "Amazon",
      bestSellerRank: null,
    },
  ],
  reason: "Steady demand.",
  complaintCount: 1,
  praiseCount: 1,
  scans: [],
  trend: null,
  notes: [],
};
const insights = {
  complaints: [{ theme: "Handle breaks", detail: "It snapped after a week.", quote: "snapped", sourceUrl: null }],
  praises: [],
  strategy: { suggestedPrice: 17, priceRationale: "Under the median.", angle: "Sturdier handle.", hooks: ["Built to last"] },
};

const get = async (id: string) => {
  const { GET } = await import("@/app/api/reports/[id]/pdf/route");
  return GET(new Request(`https://app.test/api/reports/${id}/pdf`), { params: Promise.resolve({ id }) });
};

beforeEach(() => {
  state.userId = "u1";
  state.plan = "max";
  state.tables = {
    reports: [
      { id: MINE, user_id: "u1", verdict: "GO", score: 80, result },
      { id: THEIRS, user_id: "u2", verdict: "RISKY", score: 50, result },
    ],
    report_insights: [
      { report_id: MINE, content: insights },
      { report_id: THEIRS, content: insights },
    ],
    report_margins: [{ report_id: MINE, content: { supplierCost: 4, profit: 8, percent: 53 } }],
  };
});

describe("the PDF route", () => {
  it("gives the owner a real PDF, named after the product, as a download", async () => {
    const response = await get(MINE);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="marketmind-ice-roller-pro.pdf"');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(Number(response.headers.get("content-length"))).toBe(bytes.length);
  });

  it.each(["FR", "GB", "IN", "TR", "BR", "JP", "SA", "MX", "PK"] as const)("draws a report researched for %s, in that country's currency", async (country) => {
    state.tables.reports[0].result = { ...result, country, currency: "USD" };
    const response = await get(MINE);
    expect(response.status).toBe(200);
    expect(new TextDecoder().decode(new Uint8Array(await response.arrayBuffer()).slice(0, 5))).toBe("%PDF-");
  });

  it("draws an older report that has no country or currency", async () => {
    expect((await get(MINE)).status).toBe(200);
  });

  it("answers 404, with a message, for someone else\'s report", async () => {
    const response = await get(THEIRS);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBeTruthy();
  });

  it("answers 404 for an id that isn't one", async () => {
    expect((await get("nope")).status).toBe(404);
  });

  it("keeps PDF export for Max, and for signed-in people", async () => {
    state.plan = "pro";
    expect((await get(MINE)).status).toBe(403);
    state.userId = null;
    expect((await get(MINE)).status).toBe(401);
  });

  it("says so in JSON when drawing fails, never with an empty page", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.doMock("@react-pdf/renderer", async (original) => ({
      ...(await original<object>()),
      renderToBuffer: () => Promise.reject(new Error("boom")),
    }));
    vi.resetModules();
    const { GET } = await import("@/app/api/reports/[id]/pdf/route");
    const response = await GET(new Request("https://app.test"), { params: Promise.resolve({ id: MINE }) });
    expect(response.status).toBe(500);
    expect((await response.json()).error).toContain("couldn't be made");
    vi.doUnmock("@react-pdf/renderer");
  });
});
