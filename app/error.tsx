"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();

  // Refreshing fetches the page's data again. Resetting alone would show the same failure.
  function retry() {
    startRetry(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <PageShell>
      <div role="alert">
        <h1 className="type-h1">This page didn&apos;t load</h1>
        <p className="type-lead mt-5 mb-8 text-muted">Your reports are safe. It&apos;s usually a brief hiccup, so try again.</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={retry} disabled={retrying}>
            {retrying ? "Trying" : "Try again"}
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">Go to the home page</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
