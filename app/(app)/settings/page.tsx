import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SignOutButton } from "@/components/app/sign-out-button";
import { BillingButton } from "@/components/billing-button";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/profile";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { plan } = await requireProfile();
  return (
    <PageShell>
      <h1 className="type-h1">Settings</h1>
      <div className="mt-6 grid max-w-2xl gap-4">
        <Card title="Your research">
          <p className="mt-3 mb-5 text-muted">Every verdict, score and price range in one spreadsheet.</p>
          <Button asChild variant="outline">
            <a href="/api/reports/export">
              <Download aria-hidden className="size-5" />
              Download CSV
            </a>
          </Button>
        </Card>
        <Card title="Billing">
          <p className="mt-3 mb-5 text-muted">Change your card, see invoices or cancel.</p>
          {plan === "free" ? (
            <Button asChild variant="outline">
              <Link href="/subscription">See plans</Link>
            </Button>
          ) : (
            <BillingButton variant="outline" className="max-w-48">
              Manage billing
            </BillingButton>
          )}
        </Card>
        <Card title="Account">
          <p className="mt-3 mb-5 text-muted">Signing out ends your session on every device.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/profile">Edit your name</Link>
            </Button>
            <SignOutButton />
          </div>
        </Card>
        <Card title="Privacy">
          <p className="mt-3 text-muted">What we keep, and why.</p>
          <p className="mt-2 flex gap-6">
            <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Privacy policy
            </Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Terms
            </Link>
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
