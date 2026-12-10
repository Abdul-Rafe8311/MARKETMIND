import "server-only";
import Stripe from "stripe";
import { serverEnv } from "./env";
import { publicEnv } from "./public-env";

let client: Stripe | undefined;

export function getStripe(): Stripe {
  client ??= new Stripe(serverEnv("STRIPE_SECRET_KEY"));
  return client;
}

export async function createPortalUrl(customerId: string): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${publicEnv("NEXT_PUBLIC_APP_URL")}/dashboard`,
  });
  return session.url;
}
