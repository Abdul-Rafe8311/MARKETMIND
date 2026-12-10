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

export async function createPortalUrl(customerId: string, returnUrl: string): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({ customer: customerId, return_url: returnUrl });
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
