import type { Metadata } from "next";
import Link from "next/link";
import { LockedPage } from "@/components/app/locked-page";
import { PageShell } from "@/components/page-shell";
import { CompetitorList } from "@/components/report/competitor-list";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { includesPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { getRates } from "@/lib/rates";
import { reportMoney } from "@/lib/report-money";
import { loadSaved } from "@/lib/saved";

export const metadata: Metadata = { title: "Saved products" };

export default async function SavedPage() {
  const { id, plan } = await requireProfile();
  return (
    <PageShell>
      <h1 className="type-h1 mb-6 ">Saved products</h1>
      {includesPlan(plan, "pro") ? (
        <SavedList userId={id} />
      ) : (
        <LockedPage plan="pro" title="Keep your rivals in one place">
          Save competitors from any report and come back to them here. It&apos;s part of Pro.
        </LockedPage>
      )}
    </PageShell>
  );
}

async function SavedList({ userId }: { userId: string }) {
  const [saved, rates] = await Promise.all([loadSaved(userId), getRates()]);
  if (saved.length === 0) {
    return (
      <Card className="max-w-xl">
        <p className="mb-5">Nothing saved yet. Open a report and press Save beside a competitor to keep an eye on it here.</p>
        <Button asChild>
          <Link href="/reports">Open research history</Link>
        </Button>
      </Card>
    );
  }
  const savedLinks = saved.map(({ competitor }) => competitor.link);
  return (
    <CompetitorList
      items={saved.map(({ competitor, reportId, ...market }) => ({
        competitor,
        saving: { reportId, savedLinks, locked: false },
        price: reportMoney(market, rates).format(competitor.price),
      }))}
    />
  );
}
