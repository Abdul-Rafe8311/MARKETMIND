import type { Verdict } from "@/lib/supabase/types";
import type { CurrencyCode } from "@/lib/countries";
import { formatCount, formatPrice } from "@/lib/utils";

/** Everything the email says. Built from what this person's plan may see, so nothing locked can leak into it. */
export type ReportEmail = {
  product: string;
  verdict: Verdict;
  score: number;
  reason: string;
  market: { competitorCount: number; minPrice: number; medianPrice: number; maxPrice: number };
  suggestedPrice: number | null;
  margin: { percent: number; profit: number } | null;
  competitors: { name: string; store: string; price: number; link: string }[];
  /** Null when the plan doesn't include them. */
  complaints: string[] | null;
  /** The currency every price above is in. */
  currency: CurrencyCode;
  /** Says the prices were converted, or that the exchange rate couldn't be loaded. */
  currencyNote: string | null;
  reportUrl: string;
  pricingUrl: string;
  /** Set for price alerts: what changed. */
  alert: string | null;
};

export type RenderedEmail = { subject: string; html: string; text: string };

// Email can't read the site's CSS variables, so the colours from app/tokens.css are written out here.
const COLOURS = { brand: "#5c0f24", ink: "#2a0610", shelf: "#fbf1f2", line: "#ecdade", muted: "#6f545b", white: "#ffffff" };
const VERDICT_COLOUR: Record<Verdict, string> = { GO: "#0a7a48", RISKY: "#965000", "NO-GO": "#d11f2f" };

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function renderReportEmail(email: ReportEmail): RenderedEmail {
  const subject = email.alert ? `Price change: ${email.product}` : `${email.verdict} ${email.score}/100: your ${email.product} report`;
  return { subject, html: renderHtml(email), text: renderText(email) };
}

function priceLines(email: ReportEmail): [string, string][] {
  const { market, suggestedPrice, margin, currency } = email;
  const price = (value: number) => formatPrice(value, currency);
  const lines: [string, string][] = [
    ["Rivals charge", `${price(market.minPrice)} to ${price(market.maxPrice)}, median ${price(market.medianPrice)}`],
    ["Sellers found", formatCount(market.competitorCount)],
  ];
  if (suggestedPrice !== null) lines.push(["Suggested price", price(suggestedPrice)]);
  if (margin) lines.push(["Profit margin", `${Math.round(margin.percent)}% (${price(margin.profit)} a sale)`]);
  return lines;
}

function renderText(email: ReportEmail): string {
  const parts = [`MarketMind: ${email.product}`, ""];
  if (email.alert) parts.push(email.alert, "");
  parts.push(`Verdict: ${email.verdict}, ${email.score}/100`, email.reason, "");
  parts.push(...priceLines(email).map(([label, value]) => `${label}: ${value}`), "");
  if (email.currencyNote) parts.push(email.currencyNote, "");
  if (email.competitors.length > 0) {
    parts.push(
      "Top competitors",
      ...email.competitors.map((rival, index) => `${index + 1}. ${rival.name} (${rival.store}), ${formatPrice(rival.price, email.currency)}\n   ${rival.link}`),
      "",
    );
  }
  if (email.complaints === null) parts.push(`What customers complain about is part of Pro: ${email.pricingUrl}`, "");
  else if (email.complaints.length > 0) parts.push("Top complaints", ...email.complaints.map((complaint) => `- ${complaint}`), "");
  parts.push(`View the full report: ${email.reportUrl}`, "", "Estimates from public data. Check the numbers before you buy stock.");
  return parts.join("\n");
}

function renderHtml(email: ReportEmail): string {
  const { brand, ink, shelf, line, muted, white } = COLOURS;
  const verdictColour = VERDICT_COLOUR[email.verdict];
  const cell = `padding:10px 0;border-bottom:1px solid ${line};`;
  const heading = (text: string) => `<h2 style="margin:28px 0 8px;font-size:18px;color:${brand};">${escapeHtml(text)}</h2>`;

  const facts = priceLines(email)
    .map(
      ([label, value]) =>
        `<tr><td style="${cell}color:${muted};">${escapeHtml(label)}</td><td style="${cell}text-align:right;font-weight:bold;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const rivals = email.competitors
    .map(
      (rival) =>
        `<tr><td style="${cell}"><a href="${escapeHtml(rival.link)}" style="color:${ink};font-weight:bold;">${escapeHtml(rival.name)}</a><br><span style="color:${muted};font-size:13px;">${escapeHtml(rival.store)}</span></td><td style="${cell}text-align:right;font-weight:bold;">${escapeHtml(formatPrice(rival.price, email.currency))}</td></tr>`,
    )
    .join("");
  const complaints =
    email.complaints === null
      ? `<p style="margin:0;color:${muted};">What customers complain about, and how to beat it, is part of Pro. <a href="${escapeHtml(email.pricingUrl)}" style="color:${brand};">See plans</a></p>`
      : `<ul style="margin:0;padding-left:20px;">${email.complaints.map((complaint) => `<li style="margin:4px 0;">${escapeHtml(complaint)}</li>`).join("")}</ul>`;

  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:${shelf};font-family:Helvetica,Arial,sans-serif;color:${ink};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${shelf};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${white};border-radius:8px;overflow:hidden;">
<tr><td style="background:${brand};padding:18px 24px;color:${white};font-size:20px;font-weight:bold;letter-spacing:1px;">MARKETMIND</td></tr>
<tr><td style="padding:24px;">
${email.alert ? `<p style="margin:0 0 16px;padding:12px 14px;background:${shelf};border-left:4px solid ${brand};font-weight:bold;">${escapeHtml(email.alert)}</p>` : ""}
<p style="margin:0;color:${muted};">Should you sell it?</p>
<h1 style="margin:4px 0 16px;font-size:26px;">${escapeHtml(email.product)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background:${verdictColour};color:${white};font-weight:bold;font-size:20px;padding:10px 16px;border-radius:8px;">${escapeHtml(email.verdict)}</td>
<td style="padding-left:14px;font-size:20px;font-weight:bold;">${email.score}<span style="font-size:14px;color:${muted};"> / 100</span></td>
</tr></table>
<p style="margin:16px 0 0;line-height:1.5;">${escapeHtml(email.reason)}</p>
${heading("The numbers")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${facts}</table>
${email.currencyNote ? `<p style="margin:8px 0 0;font-size:13px;color:${muted};">${escapeHtml(email.currencyNote)}</p>` : ""}
${email.competitors.length > 0 ? `${heading("Top competitors")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rivals}</table>` : ""}
${email.complaints === null || email.complaints.length > 0 ? `${heading("Top complaints")}${complaints}` : ""}
<p style="margin:32px 0 8px;"><a href="${escapeHtml(email.reportUrl)}" style="display:inline-block;background:${brand};color:${white};text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px;">View full report</a></p>
</td></tr>
<tr><td style="padding:16px 24px;background:${shelf};color:${muted};font-size:12px;">Estimates from public data. Check the numbers before you buy stock.</td></tr>
</table></td></tr></table></body></html>`;
}
