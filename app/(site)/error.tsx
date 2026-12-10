"use client";

import { TriangleAlert } from "lucide-react";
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
      <div role="alert" className="ticket-shape max-w-xl bg-shelf p-6 pr-10 sm:p-8">
        <TriangleAlert aria-hidden className="size-8 text-nogo" />
        <h1 className="label-type mt-4 text-4xl">This page didn&apos;t load</h1>
        <p className="mt-3 mb-6">Your reports are safe. It&apos;s usually a brief hiccup, so try again.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={retry} disabled={retrying}>
            {retrying ? "Trying" : "Try again"}
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Go to the home page</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
