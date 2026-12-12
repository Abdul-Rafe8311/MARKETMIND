import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  claimed: 0,
  limitAt: Infinity,
  planRequired: false,
  userId: "u1" as string | null,
  send: vi.fn(),
}));

/** Just enough of the database client: select/delete with eq filters, and the claim function. */
function table(name: string) {
  const filters: [string, unknown][] = [];
  let deleting = false;
  const matching = () => (state.tables[name] ?? []).filter((row) => filters.every(([column, value]) => row[column] === value));
  const builder = {
    select: () => builder,
    delete: () => ((deleting = true), builder),
    eq: (column: string, value: unknown) => (filters.push([column, value]), builder),
    maybeSingle: async () => ({ data: matching()[0] ?? null, error: null }),
    then: (resolve: (value: { error: null }) => void) => {
      if (deleting) state.tables[name] = (state.tables[name] ?? []).filter((row) => !matching().includes(row));
      resolve({ error: null });
    },
  };
  return builder;
}

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabase: () => ({
    from: table,
    rpc: async (_name: string, args: { p_user: string; p_type: string; p_report: string }) => {
      if (state.planRequired) return { data: null, error: { code: "42501", message: "Email reports are part of Pro" } };
      if (state.claimed >= state.limitAt) return { data: null, error: { code: "54000", message: "Email limit reached" } };
      state.claimed += 1;
      const log = state.tables.email_log ?? (state.tables.email_log = []);
      if (args.p_type === "auto" && log.some((row) => row.report_id === args.p_report && row.type === "auto")) return { data: null, error: null };
      const id = `log${state.claimed}`;
      log.push({ id, user_id: args.p_user, type: args.p_type, report_id: args.p_report });
      return { data: id, error: null };
    },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ getUser: async () => (state.userId ? { id: state.userId } : null) }));
vi.mock("@/lib/rates", async () => ({ getRates: async () => (await import("@/lib/currency")).MOCK_RATES }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: state.send };
  },
}));

const REPORT = "11111111-1111-4111-8111-111111111111";
const THEIRS = "22222222-2222-4222-8222-222222222222";
const result = {
  product: "Ice roller",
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
  complaints: [{ theme: "Handle breaks", detail: "d", quote: null, sourceUrl: null }],
  praises: [],
  strategy: { suggestedPrice: 17, priceRationale: "r", angle: "a", hooks: [] },
};

function seed(plan: "free" | "pro" | "max", emailReports = false) {
  state.tables = {
    profiles: [
      { id: "u1", email: "me@example.com", plan, plan_override: null, plan_override_until: null, email_reports: emailReports },
      { id: "u2", email: "other@example.com", plan: "max", plan_override: null, plan_override_until: null, email_reports: true },
    ],
    reports: [
      { id: REPORT, user_id: "u1", status: "done", verdict: "GO", score: 80, result },
      { id: THEIRS, user_id: "u2", status: "done", verdict: "RISKY", score: 50, result },
    ],
    report_insights: [
      { report_id: REPORT, content: insights },
      { report_id: THEIRS, content: insights },
    ],
    report_margins: [{ report_id: REPORT, content: { supplierCost: 4, profit: 8, percent: 53 } }],
    email_log: [],
  };
}

const post = async (id: string) => {
  const { POST } = await import("@/app/api/reports/[id]/email/route");
  return POST(new Request(`https://app.test/api/reports/${id}/email`, { method: "POST", body: JSON.stringify({ to: "attacker@example.com" }) }), {
    params: Promise.resolve({ id }),
  });
};

beforeEach(() => {
  seed("pro");
  state.claimed = 0;
  state.limitAt = Infinity;
  state.userId = "u1";
  state.send.mockReset().mockResolvedValue({ data: { id: "e1" }, error: null });
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("EMAIL_FROM", "MarketMind <reports@example.com>");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.test");
  vi.stubEnv("MOCK_MODE", "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("the Email this report button", () => {
  it("sends once, to the signed-in person, with the report link", async () => {
    const response = await post(REPORT);
    expect(response.status).toBe(200);
    expect(state.send).toHaveBeenCalledTimes(1);
    const message = state.send.mock.calls[0][0];
    expect(message.to).toBe("me@example.com");
    expect(message.html).toContain(`https://app.test/report/${REPORT}`);
    expect(message.text).toContain("View the full report");
    expect(state.tables.email_log).toHaveLength(1);
  });

  it("writes the prices in the currency of the country the report was researched for, with a note", async () => {
    seed("max");
    state.tables.reports[0].result = { ...result, country: "FR", currency: "USD" };
    await post(REPORT);
    const { text } = state.send.mock.calls[0][0];
    expect(text.replace(/\s/g, " ")).toContain("Suggested price: 15,30 €");
    expect(text).toContain("Prices converted to EUR at approximate rates.");
    // The profit margin percent is the same in any currency.
    expect(text).toContain("53%");
  });

  it("ignores any address in the request", async () => {
    await post(REPORT);
    expect(state.send.mock.calls.every(([message]) => message.to === "me@example.com")).toBe(true);
  });

  it("needs a signed-in person", async () => {
    state.userId = null;
    expect((await post(REPORT)).status).toBe(401);
    expect(state.send).not.toHaveBeenCalled();
  });

  it("can't send someone else's report", async () => {
    const response = await post(THEIRS);
    expect(response.status).toBe(404);
    expect(state.send).not.toHaveBeenCalled();
    expect(state.tables.email_log).toHaveLength(0);
  });

  it("says so when the report isn't a real id", async () => {
    expect((await post("nope")).status).toBe(404);
  });

  it("stops at the daily limit and sends nothing", async () => {
    state.limitAt = 0;
    const response = await post(REPORT);
    expect(response.status).toBe(429);
    expect((await response.json()).error).toContain("20");
    expect(state.send).not.toHaveBeenCalled();
  });

  it("gives the allowance back when Resend refuses", async () => {
    state.send.mockResolvedValue({ data: null, error: { name: "validation_error" } });
    expect((await post(REPORT)).status).toBe(502);
    expect(state.tables.email_log).toHaveLength(0);
  });
});

describe("without an email key", () => {
  it("skips with a clear message, doesn't crash and doesn't use the allowance", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const response = await post(REPORT);
    expect(response.status).toBe(503);
    expect(state.send).not.toHaveBeenCalled();
    expect(state.tables.email_log).toHaveLength(0);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("RESEND_API_KEY"));
  });

  it("doesn't send in mock mode, and says it did", async () => {
    vi.stubEnv("MOCK_MODE", "true");
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    expect((await post(REPORT)).status).toBe(200);
    expect(state.send).not.toHaveBeenCalled();
  });
});

describe("who may email a report", () => {
  it("free: turned away with a 403, sends nothing and uses no allowance", async () => {
    seed("free");
    const response = await post(REPORT);
    expect(response.status).toBe(403);
    expect((await response.json()).error).toBe("Email report is part of Pro.");
    expect(state.send).not.toHaveBeenCalled();
    expect(state.tables.email_log).toHaveLength(0);
  });

  it("free: not emailed automatically either, even with the setting on", async () => {
    seed("free", true);
    const { emailFinishedReport } = await import("@/lib/email/report-email");
    await expect(emailFinishedReport("u1", REPORT)).resolves.toBe("upgrade");
    expect(state.send).not.toHaveBeenCalled();
  });

  it("an admin override to pro lets a free account email", async () => {
    seed("free");
    Object.assign(state.tables.profiles[0], { plan_override: "pro", plan_override_until: null });
    expect((await post(REPORT)).status).toBe(200);
  });

  it("the database refusing the slot is the same as being turned away", async () => {
    state.planRequired = true;
    expect((await post(REPORT)).status).toBe(403);
    expect(state.send).not.toHaveBeenCalled();
    state.planRequired = false;
  });
});

describe("what the plan allows in the email", () => {
  it("pro: sends, with complaints and the suggested price", async () => {
    expect((await post(REPORT)).status).toBe(200);
  });

  it("pro: complaints and suggested price, no margin", async () => {
    await post(REPORT);
    const { html } = state.send.mock.calls[0][0];
    expect(html).toContain("Handle breaks");
    expect(html).toContain("$17.00");
    expect(html).not.toContain("Profit margin");
  });

  it("max: margin too", async () => {
    seed("max");
    await post(REPORT);
    expect(state.send.mock.calls[0][0].html).toContain("53%");
  });
});

describe("emailing every new report", () => {
  it("sends nothing while the setting is off", async () => {
    const { emailFinishedReport } = await import("@/lib/email/report-email");
    await expect(emailFinishedReport("u1", REPORT)).resolves.toBe("off");
    expect(state.send).not.toHaveBeenCalled();
  });

  it("sends once when it's on, and never twice for the same report", async () => {
    seed("pro", true);
    const { emailFinishedReport } = await import("@/lib/email/report-email");
    await expect(emailFinishedReport("u1", REPORT)).resolves.toBe("sent");
    await expect(emailFinishedReport("u1", REPORT)).resolves.toBe("duplicate");
    expect(state.send).toHaveBeenCalledTimes(1);
  });

  it("a report belonging to someone else is not sent to this person", async () => {
    seed("pro", true);
    const { emailFinishedReport } = await import("@/lib/email/report-email");
    await expect(emailFinishedReport("u1", THEIRS)).resolves.toBe("not_found");
    expect(state.send).not.toHaveBeenCalled();
  });
});

describe("price alerts", () => {
  it("email the owner with what changed, to their own address", async () => {
    const { sendReportEmail } = await import("@/lib/email/report-email");
    await expect(
      sendReportEmail({ userId: "u1", reportId: REPORT, type: "price_alert", alert: "The typical price went up from $10.00 to $12.00." }),
    ).resolves.toBe("sent");
    const message = state.send.mock.calls[0][0];
    expect(message.to).toBe("me@example.com");
    expect(message.subject).toContain("Price change");
    expect(message.html).toContain("went up from $10.00");
  });
});
