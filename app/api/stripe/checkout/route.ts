import { NextResponse } from "next/server";
import { z } from "zod";
import type { PaidPlan } from "@/lib/plans";
import { billingErrorMessage, describeBillingError } from "@/lib/billing-error";
import { requestOrigin } from "@/lib/request-origin";
import { createPortalUrl, createUpgradeUrl, getStripe, priceFor } from "@/lib/stripe";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/supabase/types";

const bodySchema = z.object({ plan: z.enum(["pro", "max"]), reportId: z.uuid().optional() });

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to upgrade." }, { status: 401 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Choose a plan and try again." }, { status: 400 });
  const { plan, reportId } = body.data;

  try {
    const { data: profile, error } = await createAdminSupabase().from("profiles").select("*").eq("id", user.id).single();
    if (error) throw new Error(error.message);
    const returnUrl = `${requestOrigin(request)}${reportId ? `/report/${reportId}` : "/dashboard"}`;
    return NextResponse.json({ url: await billingUrl(profile, plan, returnUrl) });
  } catch (error) {
    console.error(`Checkout failed for the ${plan} plan:`, describeBillingError(error));
    return NextResponse.json({ error: billingErrorMessage(error) }, { status: 502 });
  }
}

/** New customers check out. Existing ones change the subscription they have. */
async function billingUrl(profile: ProfileRow, plan: PaidPlan, returnUrl: string): Promise<string> {
  const customerId = profile.stripe_customer_id;
  if (customerId && profile.plan === "pro" && plan === "max") return createUpgradeUrl(customerId, returnUrl);
  if (customerId && profile.plan !== "free") return createPortalUrl(customerId, returnUrl);

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceFor(plan), quantity: 1 }],
    client_reference_id: profile.id,
    ...(customerId ? { customer: customerId } : { customer_email: profile.email ?? undefined }),
    success_url: `${returnUrl}?upgraded=${plan}`,
    cancel_url: returnUrl,
  });
  if (!session.url) throw new Error("Stripe returned no checkout address");
  return session.url;
}
