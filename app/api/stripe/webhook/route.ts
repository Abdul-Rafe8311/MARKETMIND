import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { serverEnv } from "@/lib/env";
import { currentPlan, getStripe } from "@/lib/stripe";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { ProfileRow } from "@/lib/supabase/types";

const UNIQUE_VIOLATION = "23505";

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
      return activatePlan(event.data.object);
    case "invoice.paid":
      return renewCredits(event.data.object);
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return syncPlan(event.data.object);
  }
}

/** Links the Stripe customer to the account that paid, then gives it what it paid for. */
async function activatePlan(session: Stripe.Checkout.Session): Promise<void> {
  const customer = customerId(session.customer);
  if (session.payment_status === "unpaid" || !session.client_reference_id || !customer) return;

  const plan = await currentPlan(customer);
  if (plan === "free") throw new Error(`Customer ${customer} paid, but for neither the Pro nor the Max price`);
  await updateProfile("id", session.client_reference_id, {
    plan,
    reports_used: 0,
    stripe_customer_id: customer,
  });
}

async function renewCredits(invoice: Stripe.Invoice): Promise<void> {
  const customer = customerId(invoice.customer);
  if (invoice.billing_reason !== "subscription_cycle" || !customer) return;
  await updateProfile("stripe_customer_id", customer, { reports_used: 0 });
}

/** Covers upgrades, downgrades, failed payments and cancellations. */
async function syncPlan(subscription: Stripe.Subscription): Promise<void> {
  const customer = customerId(subscription.customer);
  if (customer) await updateProfile("stripe_customer_id", customer, { plan: await currentPlan(customer) });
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
