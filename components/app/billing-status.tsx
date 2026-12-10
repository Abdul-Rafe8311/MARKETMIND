import { loadBilling } from "@/lib/stripe";
import { formatDate } from "@/lib/utils";

/** The next payment, straight from Stripe. Shown once it answers. */
export async function BillingStatus({ customerId }: { customerId: string }) {
  const billing = await loadBilling(customerId).catch((error: unknown) => {
    console.error("Loading billing failed:", error);
    return null;
  });
  if (!billing) return null;
  return (
    <p className="mt-1">
      {billing.ends ? "Ends" : "Renews"} {formatDate(billing.date)}
    </p>
  );
}
