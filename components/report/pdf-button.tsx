"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const FALLBACK_NAME = "marketmind-report.pdf";

/** The file name the server chose, from its Content-Disposition header. */
function fileName(response: Response): string {
  return /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? FALLBACK_NAME;
}

/** Fetches the PDF and saves it, so a failure shows a message here instead of an empty tab. */
export function PdfButton({ reportId }: { reportId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/reports/${reportId}/pdf`);
      if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
        const body: { error?: string } | null = await response.json().catch(() => null);
        setError(body?.error ?? "The PDF couldn't be made. Try again in a moment.");
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement("a"), { href: url, download: fileName(response) });
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Couldn't reach MarketMind. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Button variant="outline" disabled={busy} onClick={download}>
        {busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <Download aria-hidden className="size-5" />}
        {busy ? "Preparing PDF" : "Download PDF"}
      </Button>
      <p role="status" className="mt-2 min-h-5 text-sm">
        {error && <span className="text-nogo">{error}</span>}
      </p>
    </div>
  );
}
