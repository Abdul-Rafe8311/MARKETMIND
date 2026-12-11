import Stripe from "stripe";

const KEYS = /\b(?:sk|rk|pk|whsec)_[A-Za-z0-9_*]+/g;
const FALLBACK = "Couldn't open Stripe. Try again.";

/**
 * What to tell the visitor when Stripe didn't open. Says what went wrong for Stripe's own errors
 * and for a missing setting (by name only), and nothing more. Keys are always cut out.
 */
export function billingErrorMessage(error: unknown): string {
  if (error instanceof Stripe.errors.StripeError) return `Stripe said: ${error.message.replace(KEYS, "[key]")}`;
  const missing = error instanceof Error ? /^Missing ([A-Z0-9_]+)\./.exec(error.message) : null;
  return missing ? `${missing[1]} isn't set on the server.` : FALLBACK;
}

/** One line for the server log. */
export function describeBillingError(error: unknown): string {
  if (error instanceof Stripe.errors.StripeError) {
    return `${error.type} ${error.code ?? ""} (HTTP ${error.statusCode ?? "?"}, request ${error.requestId ?? "?"}): ${error.message.replace(KEYS, "[key]")}`;
  }
  return error instanceof Error ? error.message.replace(KEYS, "[key]") : String(error);
}
