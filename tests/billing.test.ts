import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { billingErrorMessage } from "@/lib/billing-error";
import { requestOrigin } from "@/lib/request-origin";

const post = (url: string, headers: Record<string, string> = {}) => new Request(url, { method: "POST", headers });

describe("request origin", () => {
  it("uses the address the visitor used, behind Vercel's proxy", () => {
    const request = post("https://internal.vercel.app/api/stripe/checkout", {
      "x-forwarded-host": "marketmind.abdulrafe.tech",
      "x-forwarded-proto": "https",
    });
    expect(requestOrigin(request)).toBe("https://marketmind.abdulrafe.tech");
  });

  it("falls back to the Origin header, then the request address", () => {
    expect(requestOrigin(post("http://localhost:3000/api/x", { origin: "https://other.example" }))).toBe("https://other.example");
    expect(requestOrigin(post("http://localhost:3000/api/x"))).toBe("http://localhost:3000");
  });
});

describe("billing error text", () => {
  it("says what Stripe said, without the key", () => {
    const error = new Stripe.errors.StripeInvalidRequestError({
      type: "invalid_request_error",
      message: "No such price: 'price_1'. Key sk_test_abc123",
    });
    const message = billingErrorMessage(error);
    expect(message).toContain("No such price");
    expect(message).not.toContain("sk_test_abc123");
  });

  it("names a missing setting, and nothing else", () => {
    expect(billingErrorMessage(new Error("Missing STRIPE_SECRET_KEY. Add it to .env (see .env.example)."))).toBe(
      "STRIPE_SECRET_KEY isn't set on the server.",
    );
  });

  it("keeps anything else to itself", () => {
    expect(billingErrorMessage(new Error("connect ECONNREFUSED 10.0.0.1:5432"))).toBe("Couldn't open Stripe. Try again.");
  });
});
