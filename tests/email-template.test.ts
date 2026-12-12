import { describe, expect, it } from "vitest";
import { renderReportEmail, type ReportEmail } from "@/lib/email/template";

const base: ReportEmail = {
  product: "Ice <roller>",
  verdict: "GO",
  score: 78,
  reason: "Demand is steady & rivals are weak.",
  market: { competitorCount: 14, minPrice: 9.99, medianPrice: 19.5, maxPrice: 39 },
  suggestedPrice: 21.99,
  margin: { percent: 62, profit: 13.6 },
  competitors: [
    { name: "Rival One", store: "Amazon", price: 18.5, link: "https://example.com/one?a=1&b=2" },
    { name: "Rival Two", store: "Etsy", price: 22, link: "https://example.com/two" },
    { name: "Rival Three", store: "eBay", price: 25, link: "https://example.com/three" },
  ],
  complaints: ["Handle breaks", "Too small"],
  currency: "USD",
  currencyNote: null,
  reportUrl: "https://app.test/report/abc",
  pricingUrl: "https://app.test/pricing",
  alert: null,
};

describe("renderReportEmail", () => {
  it("has the verdict, score, product, prices, rivals, complaints and the button", () => {
    const { subject, html, text } = renderReportEmail(base);
    expect(subject).toBe("GO 78/100: your Ice <roller> report");
    for (const part of [
      "GO",
      "78",
      "$21.99",
      "62%",
      "Rival One",
      "Rival Three",
      "Handle breaks",
      'href="https://app.test/report/abc"',
      "View full report",
    ]) {
      expect(html).toContain(part);
    }
    expect(text).toContain("Verdict: GO, 78/100");
    expect(text).toContain("View the full report: https://app.test/report/abc");
    expect(text).toContain("- Handle breaks");
  });

  it("escapes anything that came from the web", () => {
    const { html } = renderReportEmail({ ...base, reason: '<script>alert("x")</script>' });
    expect(html).not.toContain("<script>");
    expect(html).toContain("Ice &lt;roller&gt;");
    expect(html).toContain("a=1&amp;b=2");
  });

  it("offers Pro instead of complaints on a free plan, and shows no suggested price or margin", () => {
    const { html, text } = renderReportEmail({ ...base, complaints: null, suggestedPrice: null, margin: null });
    expect(html).toContain("is part of Pro");
    expect(html).toContain("https://app.test/pricing");
    expect(html).not.toContain("Suggested price");
    expect(html).not.toContain("Profit margin");
    expect(text).toContain("part of Pro");
  });

  it("opens a price alert with what changed", () => {
    const { subject, html, text } = renderReportEmail({ ...base, alert: "The typical price went down from $20.00 to $18.00." });
    expect(subject).toBe("Price change: Ice <roller>");
    expect(html).toContain("went down from $20.00 to $18.00");
    expect(text.startsWith("MarketMind: Ice <roller>\n\nThe typical price went down")).toBe(true);
  });
});
