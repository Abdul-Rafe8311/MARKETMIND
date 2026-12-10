import type { Metadata } from "next";
import { LockedPage } from "@/components/app/locked-page";
import { PageShell } from "@/components/page-shell";
import { WatchList } from "@/components/watch-list";
import { includesPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";

export const metadata: Metadata = { title: "Price watch" };

export default async function WatchPage() {
  const { plan } = await requireProfile();
  return (
    <PageShell>
      <h1 className="label-type text-4xl sm:text-5xl">Price watch</h1>
      <p className="mt-3 mb-6 max-w-[55ch] text-muted">We check what competitors charge every day, so you know when the market moves.</p>
      {includesPlan(plan, "max") ? (
        <WatchList />
      ) : (
        <LockedPage plan="max" title="Know when rivals change their price">
          Pick products to watch and see how their price moves. It&apos;s part of Max.
        </LockedPage>
      )}
    </PageShell>
  );
}
