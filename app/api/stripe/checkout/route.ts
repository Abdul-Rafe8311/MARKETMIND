import { NextResponse } from "next/server";
import { z } from "zod";
import { publicEnv } from "@/lib/public-env";
import { createPortalUrl, getStripe } from "@/lib/stripe";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/supabase/types";

const bodySchema = z.object({ reportId: z.uuid().optional() });

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to upgrade." }, { status: 401 });

  const body = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "That report doesn't exist." }, { status: 400 });

  try {
    const { data: profile, error } = await createAdminSupabase().from("profiles").select("*").eq("id", user.id).single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ url: await billingUrl(profile, body.data.reportId) });
  } catch (error) {
    console.error("Checkout failed:", error);
    return NextResponse.json({ error: "Checkout didn't open. Try again." }, { status: 502 });
  }
}

/** Checkout for free users; the billing portal for anyone already subscribed. */
async function billingUrl(profile: ProfileRow, reportId: string | undefined): Promise<string> {
  if (profile.plan === "pro" && profile.stripe_customer_id) return createPortalUrl(profile.stripe_customer_id);

  const returnTo = `${publicEnv("NEXT_PUBLIC_APP_URL")}${reportId ? `/report/${reportId}` : "/dashboard"}`;
  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: publicEnv("NEXT_PUBLIC_STRIPE_PRICE_ID"), quantity: 1 }],
    client_reference_id: profile.id,
    ...(profile.stripe_customer_id
      ? { customer: profile.stripe_customer_id }
      : { customer_email: profile.email ?? undefined }),
    success_url: `${returnTo}?upgraded=1`,
    cancel_url: returnTo,
  });
  if (!session.url) throw new Error("Stripe returned no checkout address");
  return session.url;
}
