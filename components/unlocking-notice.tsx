"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PLANS, type PaidPlan } from "@/lib/plans";

const MAX_CHECKS = 20;

/** Shown after checkout until Stripe's webhook upgrades the account. */
export function UnlockingNotice({ plan }: { plan: PaidPlan }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const waiting = checks < MAX_CHECKS;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setChecks(checks + 1);
      router.refresh();
    }, 2000);
    return () => clearTimeout(timer);
  }, [checks, waiting, router]);

  return (
    <p role="status" className="mb-6 rounded-3xl bg-brand px-6 py-4 font-semibold text-on-brand">
      {waiting
        ? `Payment received. Unlocking ${PLANS[plan].name} now.`
        : "Payment received, but unlocking is taking longer than usual. Reload this page in a minute."}
    </p>
  );
}
