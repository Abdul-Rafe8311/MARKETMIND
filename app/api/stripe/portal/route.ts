import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/profile";
import { publicEnv } from "@/lib/public-env";
import { createPortalUrl } from "@/lib/stripe";
import { getUser } from "@/lib/supabase/server";

export async function POST() {
  if (!(await getUser())) return NextResponse.json({ error: "Sign in to manage billing." }, { status: 401 });

  const profile = await requireProfile();
  if (!profile.stripe_customer_id) {
    return NextResponse.json({ error: "There's no billing to manage yet." }, { status: 400 });
  }
  const returnUrl = `${publicEnv("NEXT_PUBLIC_APP_URL")}/subscription`;
  try {
    return NextResponse.json({ url: await createPortalUrl(profile.stripe_customer_id, returnUrl) });
  } catch (error) {
    console.error("Billing portal failed:", error);
    return NextResponse.json({ error: "Billing didn't open. Try again." }, { status: 502 });
  }
}
