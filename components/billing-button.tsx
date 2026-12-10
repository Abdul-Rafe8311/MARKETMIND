"use client";

import type { ReactNode } from "react";
import { usePost } from "@/lib/use-post";
import { Button } from "./ui/button";

type BillingButtonProps = {
  action: "checkout" | "portal";
  reportId?: string;
  variant?: "default" | "ticket" | "outline";
  className?: string;
  children: ReactNode;
};

/** Opens Stripe: checkout to upgrade, or the portal to manage a subscription. */
export function BillingButton({ action, reportId, variant, className, children }: BillingButtonProps) {
  const { post, busy, error } = usePost<{ url: string }>(`/api/stripe/${action}`);

  async function open() {
    const result = await post({ reportId });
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
