import "server-only";
import { z } from "zod";
import { type AdminUser, parseUsers } from "@/lib/admin/users";
import { describeBillingError } from "@/lib/billing-error";
import { productTitle, titleFor } from "@/lib/report-title";
import { getStripe, planForPrices } from "@/lib/stripe";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Plan, Verdict } from "@/lib/supabase/types";

/** One user, or null for an id nobody has. */
export async function loadAdminUser(id: string): Promise<AdminUser | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await createAdminSupabase().rpc("admin_list_users", {
    p_search: "",
    p_sort: "joined",
    p_desc: true,
    p_limit: 1,
    p_offset: 0,
    p_user_id: id,
  });
  if (error) throw new Error(`Loading the user failed: ${error.message}`);
  return parseUsers(data)[0] ?? null;
}

export type UserReport = { id: string; title: string; verdict: Verdict | null; status: "running" | "done" | "failed"; createdAt: string };

const REPORTS_SHOWN = 50;

const reportRowSchema = z.object({
  id: z.string(),
  query: z.string(),
  status: z.enum(["running", "done", "failed"]),
  verdict: z.enum(["GO", "RISKY", "NO-GO"]).nullable(),
  created_at: z.string(),
  product: z.string().nullable(),
});

/** Only what the list shows: the report's own result and paid content stay in the database. */
export async function loadUserReports(userId: string): Promise<UserReport[]> {
  const { data, error } = await createAdminSupabase()
    .from("reports")
    .select("id, query, status, verdict, created_at, product:result->>product")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(REPORTS_SHOWN);
  if (error) throw new Error(`Loading the reports failed: ${error.message}`);
  return z
    .array(reportRowSchema)
    .parse(data)
    .map(({ id, query, status, verdict, created_at, product }) => ({
      id,
      title: product ? productTitle(product) : titleFor(query, null),
      verdict,
      status,
      createdAt: created_at,
    }));
}

export type StripeStatus =
  { kind: "none" } | { kind: "error" } | { kind: "found"; subscriptions: { status: string; plan: Plan; renews: string | null; ends: boolean }[] };

/** What Stripe says about a customer. No card or payment details are read. */
export async function loadStripeStatus(customerId: string | null): Promise<StripeStatus> {
  if (!customerId) return { kind: "none" };
  try {
    const { data } = await getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 5 });
    return {
      kind: "found",
      subscriptions: data.map((subscription) => {
        const seconds = subscription.cancel_at ?? subscription.items.data[0]?.current_period_end;
        return {
          status: subscription.status,
          plan: planForPrices(subscription.items.data.map((item) => item.price.id)),
          renews: seconds ? new Date(seconds * 1000).toISOString() : null,
          ends: subscription.cancel_at !== null || subscription.cancel_at_period_end,
        };
      }),
    };
  } catch (error) {
    console.error("Reading a customer from Stripe failed:", describeBillingError(error));
    return { kind: "error" };
  }
}

export type EmailStats = { last24Hours: number; total: number };

/** How many emails this person has been sent, from the log. */
export async function loadEmailStats(userId: string): Promise<EmailStats> {
  const admin = createAdminSupabase();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [recent, all] = await Promise.all([
    admin.from("email_log").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since),
    admin.from("email_log").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  if (recent.error || all.error) throw new Error(`Loading the email count failed: ${(recent.error ?? all.error)?.message}`);
  return { last24Hours: recent.count ?? 0, total: all.count ?? 0 };
}
