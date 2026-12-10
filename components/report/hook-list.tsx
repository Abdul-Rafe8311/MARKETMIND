"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Ready-made ad lines, each with a copy button. */
export function HookList({ hooks }: { hooks: string[] }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(hook: string) {
    try {
      await navigator.clipboard.writeText(hook);
      setCopied(hook);
    } catch {
      // Blocked by the browser. The text can still be selected by hand.
      setCopied(null);
    }
  }

  return (
    <ul className="mt-3 space-y-3">
      {hooks.map((hook) => {
        const Icon = copied === hook ? Check : Copy;
        return (
          <li key={hook} className="flex items-center justify-between gap-3 rounded-xl border border-edge bg-card py-2 pr-2 pl-4">
            <span className="text-lg leading-snug">{hook}</span>
            <button
              type="button"
              onClick={() => copy(hook)}
              aria-label={`Copy: ${hook}`}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-edge"
            >
              <Icon aria-hidden className="size-4" />
              <span aria-live="polite">{copied === hook ? "Copied" : "Copy"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
