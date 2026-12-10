import { Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UpgradeButton } from "@/components/app/upgrade-button";
import { PageShell } from "@/components/page-shell";
import { CompetitorList } from "@/components/report/competitor-list";
import { Button } from "@/components/ui/button";
import { includesPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { loadSaved } from "@/lib/saved";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const { id, plan } = await requireProfile();
  return (
    <PageShell>
      <h1 className="label-type mb-6 text-4xl sm:text-5xl">Saved competitors</h1>
      {includesPlan(plan, "pro") ? <SavedList userId={id} /> : <LockedSaved />}
    </PageShell>
  );
}

async function SavedList({ userId }: { userId: string }) {
  const saved = await loadSaved(userId);
  if (saved.length === 0) {
    return (
      <div className="max-w-xl bg-shelf p-6">
        <p className="mb-5">Nothing saved yet. Open a report and press Save beside a competitor to keep an eye on it here.</p>
        <Button asChild>
          <Link href="/reports">Open my reports</Link>
        </Button>
      </div>
    );
  }
  const savedLinks = saved.map(({ competitor }) => competitor.link);
  return (
    <CompetitorList
      items={saved.map(({ competitor, reportId }) => ({ competitor, saving: { reportId, savedLinks, locked: false } }))}
    />
  );
}

function LockedSaved() {
  return (
    <div className="ticket-shape max-w-xl bg-ticket p-6 text-on-ticket sm:p-8">
      <Lock aria-hidden className="size-7" />
      <p className="label-type mt-4 text-3xl text-balance">Keep your rivals in one place</p>
      <p className="mt-2 mb-5">Save competitors from any report and come back to them here. It&apos;s part of Pro.</p>
      <div className="max-w-xs">
        <UpgradeButton to="pro" />
      </div>
    </div>
  );
}
