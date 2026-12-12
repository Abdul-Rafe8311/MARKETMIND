import "server-only";
import { currencyNote } from "@/lib/currency";
import { currencyOf } from "@/lib/countries";
import { includesPlan, effectivePlan } from "@/lib/plans";
import { getRates } from "@/lib/rates";
import { reportMoney } from "@/lib/report-money";
import { insightsSchema, marginSchema, reportResultSchema } from "@/lib/schemas/report";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { renderReportEmail, type ReportEmail } from "./template";
import { deliver } from "./transport";

/** Most emails one person can be sent in 24 hours, whatever the reason. */
export const DAILY_EMAIL_LIMIT = 20;

const LIMIT_REACHED = "54000";
/** What the database raises when the person's plan doesn't include email reports. */
const PLAN_REQUIRED = "42501";
const RIVALS_SHOWN = 3;
const COMPLAINTS_SHOWN = 3;

export type EmailType = "manual" | "auto" | "price_alert";
export type SendOutcome = "sent" | "skipped" | "limit" | "upgrade" | "not_found" | "duplicate" | "failed";

type Request = {
  /** The owner of the report, and the only person it is ever sent to. */
  userId: string;
  reportId: string;
  type: EmailType;
  alert?: string;
  /** Used for links when NEXT_PUBLIC_APP_URL isn't set. */
  origin?: string;
};

/** The address links point at. */
function siteUrl(origin?: string): string | null {
  return (process.env.NEXT_PUBLIC_APP_URL || origin || "").replace(/\/+$/, "") || null;
}

/**
 * Emails one finished report to the person who owns it. Never throws, and never sends to anyone else:
 * the address is read from the owner's own profile, and the report must be theirs.
 */
export async function sendReportEmail(request: Request): Promise<SendOutcome> {
  try {
    return await send(request);
  } catch (error) {
    console.error(`Emailing report ${request.reportId} failed:`, error);
    return "failed";
  }
}

async function send({ userId, reportId, type, alert, origin }: Request): Promise<SendOutcome> {
  const base = siteUrl(origin);
  if (!base) {
    console.error("Email skipped: set NEXT_PUBLIC_APP_URL so the email can link to the report.");
    return "skipped";
  }
  const email = await buildEmail(userId, reportId, base, alert ?? null);
  if (email === "upgrade" || !email) return email ?? "not_found";

  const slot = await claimSlot(userId, type, reportId);
  if (slot === "limit" || slot === "duplicate" || slot === "upgrade") return slot;

  try {
    const { subject, html, text } = renderReportEmail(email.content);
    const delivery = await deliver({ to: email.to, subject, html, text });
    if (delivery === "skipped") await giveBack(slot);
    return delivery;
  } catch (error) {
    await giveBack(slot);
    throw error;
  }
}

type Built = { to: string; content: ReportEmail };

/** What this person's plan may see of their own finished report, or null if it isn't theirs or isn't ready. */
async function buildEmail(userId: string, reportId: string, base: string, alert: string | null): Promise<Built | "upgrade" | null> {
  const admin = createAdminSupabase();
  const [profile, report] = await Promise.all([
    admin.from("profiles").select("email, plan, plan_override, plan_override_until").eq("id", userId).maybeSingle(),
    admin.from("reports").select("status, verdict, score, result").eq("id", reportId).eq("user_id", userId).maybeSingle(),
  ]);
  const result = reportResultSchema.safeParse(report.data?.result);
  if (!profile.data?.email || report.data?.status !== "done" || !report.data.verdict || report.data.score === null || !result.success) return null;

  const plan = effectivePlan(profile.data);
  // Email reports are part of Pro. Free is turned away here, and again by the database when a slot is claimed.
  if (!includesPlan(plan, "pro")) return "upgrade";
  const [insights, margin] = await Promise.all([
    admin.from("report_insights").select("content").eq("report_id", reportId).maybeSingle(),
    includesPlan(plan, "max") ? admin.from("report_margins").select("content").eq("report_id", reportId).maybeSingle() : null,
  ]);
  const paid = insightsSchema.safeParse(insights.data?.content).data;
  const profit = margin ? marginSchema.safeParse(margin.data?.content).data : undefined;
  const money = reportMoney(result.data, await getRates());
  const { convert } = money;

  return {
    to: profile.data.email,
    content: {
      product: result.data.product,
      verdict: report.data.verdict,
      score: report.data.score,
      reason: result.data.reason,
      market: {
        ...result.data.market,
        minPrice: convert(result.data.market.minPrice),
        medianPrice: convert(result.data.market.medianPrice),
        maxPrice: convert(result.data.market.maxPrice),
      },
      suggestedPrice: paid ? convert(paid.strategy.suggestedPrice) : null,
      margin: profit ? { percent: profit.percent, profit: convert(profit.profit) } : null,
      competitors: result.data.competitors
        .slice(0, RIVALS_SHOWN)
        .map(({ name, store, price, link }) => ({ name, store, price: convert(price), link })),
      complaints: paid?.complaints.slice(0, COMPLAINTS_SHOWN).map(({ theme }) => theme) ?? [],
      currency: money.currency,
      currencyNote: currencyNote(result.data.currency, currencyOf(result.data.country), money),
      reportUrl: `${base}/report/${reportId}`,
      pricingUrl: `${base}/pricing`,
      alert,
    },
  };
}

type Slot = string | "limit" | "duplicate" | "upgrade";

/** Counts this email against the person's day before it's sent. */
async function claimSlot(userId: string, type: EmailType, reportId: string): Promise<Slot> {
  const { data, error } = await createAdminSupabase().rpc("claim_email_slot", {
    p_user: userId,
    p_type: type,
    p_report: reportId,
    p_limit: DAILY_EMAIL_LIMIT,
  });
  if (error?.code === LIMIT_REACHED) return "limit";
  if (error?.code === PLAN_REQUIRED) return "upgrade";
  if (error) throw new Error(`Claiming an email slot failed: ${error.message}`);
  return data ?? "duplicate";
}

/** A send that didn't happen shouldn't use up the day's allowance. */
async function giveBack(slot: string): Promise<void> {
  const { error } = await createAdminSupabase().from("email_log").delete().eq("id", slot);
  if (error) console.error("Giving back an email slot failed:", error.message);
}

/** After a report finishes: emails it if its owner asked for every report to be sent. */
export async function emailFinishedReport(userId: string, reportId: string): Promise<SendOutcome | "off"> {
  const { data } = await createAdminSupabase().from("profiles").select("email_reports").eq("id", userId).maybeSingle();
  if (data?.email_reports !== true) return "off";
  return sendReportEmail({ userId, reportId, type: "auto" });
}
