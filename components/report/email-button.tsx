"use client";

import { Check, Loader2, Mail } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { usePost } from "@/lib/use-post";

/** Sends the report to the signed-in person's own inbox. */
export function EmailButton({ reportId }: { reportId: string }) {
  const { post, busy, error } = usePost(`/api/reports/${reportId}/email`, { reusable: true });
  const [sent, setSent] = useState(false);

  async function send() {
    setSent(false);
    const result = await post();
    setSent(result.ok);
  }

  return (
    <div>
      <Button variant="outline" disabled={busy} onClick={send}>
        {busy ? (
          <Loader2 aria-hidden className="size-5 animate-spin" />
        ) : sent ? (
          <Check aria-hidden className="size-5" />
        ) : (
          <Mail aria-hidden className="size-5" />
        )}
        {busy ? "Sending" : sent ? "Sent. Send again" : "Email this report"}
      </Button>
      <p role="status" className="mt-2 min-h-5 text-sm">
        {sent && <span className="text-go">Sent to your inbox.</span>}
        {error && <span className="text-nogo">{error}</span>}
      </p>
    </div>
  );
}
