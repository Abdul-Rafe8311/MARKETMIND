import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { serverEnv } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { ProfileRow } from "@/lib/supabase/types";

const UNIQUE_VIOLATION = "23505";
const PAYING_STATUSES: Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

export async function POST(request: Request) {
  const event = await verify(request);
  if (!event) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  try {
    if (!(await claimEvent(event.id))) return NextResponse.json({ received: true });
    await handleEvent(event);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(`Stripe event ${event.id} failed:`, error);
    await createAdminSupabase().from("stripe_events").delete().eq("id", event.id);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

/** The raw body must reach Stripe unchanged, so it is read as text. */
async function verify(request: Request): Promise<Stripe.Event | null> {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return null;
  try {
    return getStripe().webhooks.constructEvent(await request.text(), signature, serverEnv("STRIPE_WEBHOOK_SECRET"));
  } catch (error) {
    console.error("Stripe webhook rejected:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Stripe can deliver an event twice. Returns false if this one was already handled. */
async function claimEvent(id: string): Promise<boolean> {
  const { error } = await createAdminSupabase().from("stripe_events").insert({ id });
  if (!error) return true;
  if (error.code === UNIQUE_VIOLATION) return false;
  throw new Error(error.message);
}

async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
      return activatePro(event.data.object);
    case "invoice.paid":
      return renewCredits(event.data.object);
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return syncPlan(event.data.object.id);
  }
}

async function activatePro(session: Stripe.Checkout.Session): Promise<void> {
  if (session.payment_status === "unpaid" || !session.client_reference_id) return;
  await updateProfile("id", session.client_reference_id, {
    plan: "pro",
    reports_used: 0,
    stripe_customer_id: customerId(session.customer),
  });
}

async function renewCredits(invoice: Stripe.Invoice): Promise<void> {
  const customer = customerId(invoice.customer);
  if (invoice.billing_reason !== "subscription_cycle" || !customer) return;
  await updateProfile("stripe_customer_id", customer, { reports_used: 0 });
}

/** Reads the subscription fresh, because Stripe doesn't promise event order. */
async function syncPlan(subscriptionId: string): Promise<void> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const customer = customerId(subscription.customer);
  if (!customer) return;
  const plan = PAYING_STATUSES.includes(subscription.status) ? "pro" : "free";
  await updateProfile("stripe_customer_id", customer, { plan });
}

async function updateProfile(
  column: "id" | "stripe_customer_id",
  value: string,
  changes: Partial<ProfileRow>,
): Promise<void> {
  const { error } = await createAdminSupabase().from("profiles").update(changes).eq(column, value);
  if (error) throw new Error(error.message);
}

function customerId(customer: string | { id: string } | null): string | null {
  return typeof customer === "string" ? customer : (customer?.id ?? null);
}
