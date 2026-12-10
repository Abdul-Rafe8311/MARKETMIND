"use client";

import type { ReactNode } from "react";
import type { PaidPlan } from "@/lib/plans";
import { usePost } from "@/lib/use-post";
import { Button } from "./ui/button";

type BillingButtonProps = {
  /** The plan to buy. Without one, the button opens billing. */
  plan?: PaidPlan;
  reportId?: string;
  variant?: "default" | "ticket" | "outline";
  className?: string;
  children: ReactNode;
};

/** Opens Stripe: checkout to upgrade, or the portal to manage a subscription. */
export function BillingButton({ plan, reportId, variant, className, children }: BillingButtonProps) {
  const { post, busy, error } = usePost<{ url: string }>(`/api/stripe/${plan ? "checkout" : "portal"}`);

  async function open() {
    const result = await post({ plan, reportId });
    if (result.ok) window.location.assign(result.data.url);
  }

  return (
    <div className={className}>
      <Button variant={variant} className="w-full" disabled={busy} onClick={open}>
        {busy ? "Opening Stripe" : children}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
