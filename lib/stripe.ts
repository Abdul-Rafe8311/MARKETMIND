import "server-only";
import Stripe from "stripe";
import { serverEnv } from "./env";
import type { PaidPlan } from "./plans";
import { publicEnv } from "./public-env";
import type { Plan } from "./supabase/types";

const PAYING_STATUSES: Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

let client: Stripe | undefined;

export function getStripe(): Stripe {
  client ??= new Stripe(serverEnv("STRIPE_SECRET_KEY"));
  return client;
}

export function priceFor(plan: PaidPlan): string {
  return publicEnv(plan === "max" ? "NEXT_PUBLIC_STRIPE_PRICE_MAX" : "NEXT_PUBLIC_STRIPE_PRICE_PRO");
}

/** The best plan among these price IDs. Prices we don't sell count for nothing. */
export function planForPrices(priceIds: string[]): Plan {
  if (priceIds.includes(priceFor("max"))) return "max";
  return priceIds.includes(priceFor("pro")) ? "pro" : "free";
}

async function payingSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  const { data } = await getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 20 });
  return data.filter((subscription) => PAYING_STATUSES.includes(subscription.status));
}

/** What a customer pays for right now, read fresh because Stripe events can arrive out of order. */
export async function currentPlan(customerId: string): Promise<Plan> {
  const subscriptions = await payingSubscriptions(customerId);
  return planForPrices(subscriptions.flatMap(({ items }) => items.data.map((item) => item.price.id)));
}

export type Billing = { date: string; ends: boolean };

/** When a customer is next charged, or when a subscription they cancelled ends. */
export async function loadBilling(customerId: string): Promise<Billing | null> {
  const [subscription] = await payingSubscriptions(customerId);
  if (!subscription) return null;
  const seconds = subscription.cancel_at ?? subscription.items.data[0].current_period_end;
  return { date: new Date(seconds * 1000).toISOString(), ends: subscription.cancel_at !== null || subscription.cancel_at_period_end };
}

let portalId: Promise<string> | undefined;

/** Our billing portal settings, made once. Stripe's own default doesn't let people switch plans. */
function portalConfiguration(): Promise<string> {
  portalId ??= findOrCreatePortal().catch((error) => {
    portalId = undefined;
    throw error;
  });
  return portalId;
}

async function findOrCreatePortal(): Promise<string> {
  const prices = [priceFor("pro"), priceFor("max")];
  const marker = prices.join(",");
  const { data: existing } = await getStripe().billingPortal.configurations.list({ active: true, limit: 100 });
  const ours = existing.find(({ metadata }) => metadata?.marketmind === marker);
  if (ours) return ours.id;

  const plans = await Promise.all(prices.map((price) => getStripe().prices.retrieve(price)));
  const { id } = await getStripe().billingPortal.configurations.create({
    metadata: { marketmind: marker },
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price"],
        proration_behavior: "always_invoice",
        products: plans.map(({ id: price, product }) => ({
          product: typeof product === "string" ? product : product.id,
          prices: [price],
        })),
      },
    },
  });
  return id;
}

export async function createPortalUrl(customerId: string, returnUrl: string): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({
    configuration: await portalConfiguration(),
    customer: customerId,
    return_url: returnUrl,
  });
  return session.url;
}

/**
 * A Stripe page that confirms moving an existing subscription to Max.
 * Checkout would start a second subscription and charge for both.
 */
export async function createUpgradeUrl(customerId: string, returnUrl: string): Promise<string> {
  const [subscription] = await payingSubscriptions(customerId);
  if (!subscription) throw new Error(`Customer ${customerId} has no subscription to upgrade`);

  const session = await getStripe().billingPortal.sessions.create({
    configuration: await portalConfiguration(),
    customer: customerId,
    return_url: returnUrl,
    flow_data: {
      type: "subscription_update_confirm",
      subscription_update_confirm: {
        subscription: subscription.id,
        items: [{ id: subscription.items.data[0].id, price: priceFor("max"), quantity: 1 }],
      },
      after_completion: { type: "redirect", redirect: { return_url: `${returnUrl}?upgraded=max` } },
    },
  });
  return session.url;
}
