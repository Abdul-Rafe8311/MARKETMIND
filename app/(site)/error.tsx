"use client";

import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <PageShell>
      <h1 className="label-type text-4xl">This page didn&apos;t load</h1>
      <p className="mt-3 mb-6">Your reports are safe. Try loading it again.</p>
      <Button onClick={reset}>Try again</Button>
    </PageShell>
  );
}
