"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { usePost } from "@/lib/use-post";

type WatchButtonProps = { reportId: string; watching: boolean };

/** Give it a key of `watching`, so it resets once the page shows the new state. */
export function WatchButton({ reportId, watching }: WatchButtonProps) {
  const router = useRouter();
  const { post, busy, error } = usePost(`/api/reports/${reportId}/watch`);

  async function toggle() {
    const result = await post({ watching: !watching });
    if (result.ok) router.refresh();
  }

  return (
    <>
      <Button variant={watching ? "outline" : "default"} disabled={busy} onClick={toggle}>
        {busy ? (watching ? "Stopping" : "Checking prices") : watching ? "Stop watching" : "Watch prices"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
    </>
  );
}
