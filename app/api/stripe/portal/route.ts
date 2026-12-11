import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/profile";
import { billingErrorMessage, describeBillingError } from "@/lib/billing-error";
import { requestOrigin } from "@/lib/request-origin";
import { createPortalUrl } from "@/lib/stripe";
import { getUser } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "Sign in to manage billing." }, { status: 401 });

  const profile = await requireProfile();
  if (!profile.stripe_customer_id) {
    return NextResponse.json({ error: "There's no billing to manage yet." }, { status: 400 });
  }
  const returnUrl = `${requestOrigin(request)}/subscription`;
  try {
    return NextResponse.json({ url: await createPortalUrl(profile.stripe_customer_id, returnUrl) });
  } catch (error) {
    console.error("Billing portal failed:", describeBillingError(error));
    return NextResponse.json({ error: billingErrorMessage(error) }, { status: 502 });
  }
}
