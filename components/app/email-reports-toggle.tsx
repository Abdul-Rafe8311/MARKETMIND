"use client";

import { useState, useTransition } from "react";
import { setEmailReportsAction } from "@/app/(app)/email-actions";
import { cn } from "@/lib/utils";

/** A switch for "Email me every new report automatically". Shows the new state at once and goes back if saving fails. */
export function EmailReportsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();

  function flip() {
    const next = !on;
    setOn(next);
    setFailed(false);
    startSaving(async () => {
      const { ok } = await setEmailReportsAction(next);
      if (!ok) {
        setOn(!next);
        setFailed(true);
      }
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span id="email-reports-label" className="font-semibold">
          Email me every new report automatically
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="email-reports-label"
          disabled={saving}
          onClick={flip}
          className="grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-60"
        >
          <span aria-hidden className={cn("relative block h-7 w-12 rounded-full transition-colors", on ? "bg-brand" : "bg-ink/30")}>
            <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-paper transition-transform", on && "translate-x-5")} />
          </span>
        </button>
      </div>
      <p role="status" className="mt-1 min-h-5 text-sm">
        {failed && <span className="text-nogo">That didn&apos;t save. Try again.</span>}
      </p>
    </div>
  );
}
