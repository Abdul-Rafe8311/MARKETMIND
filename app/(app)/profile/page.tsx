import type { Metadata } from "next";
import Link from "next/link";
import { EmailReportsToggle } from "@/components/app/email-reports-toggle";
import { NameForm } from "@/components/app/name-form";
import { Card } from "@/components/ui/card";
import { SignOutButton } from "@/components/app/sign-out-button";
import { PageShell } from "@/components/page-shell";
import { displayName } from "@/lib/display-name";
import { includesPlan, PLANS } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase/server";
import { formatDate, pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const [profile, user] = await Promise.all([requireProfile(), getUser()]);
  const { email, plan, created_at, reports_used, email_reports } = profile;
  const name = user ? displayName(user) : "";
  const facts = [
    ["Email", email ?? "Not set"],
    ["Signs in with", user?.app_metadata.provider === "google" ? "Google" : "Email link"],
    ["Plan", PLANS[plan].name],
    ["Used this month", pluralise(reports_used, "report")],
    ["Joined", formatDate(created_at)],
  ];
  return (
    <PageShell>
      <h1 className="type-h1">Profile</h1>
      <div className="mt-6 grid max-w-2xl gap-4">
        <Card className="flex items-center gap-4">
          <span aria-hidden className="type-display grid size-16 shrink-0 place-items-center rounded-full bg-brand text-3xl text-on-brand uppercase">
            {(name || email || "?").charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="text-xl font-semibold break-words">{name || "Add your name"}</p>
            {email && <p className="text-muted break-all">{email}</p>}
          </div>
        </Card>
        <Card>
          <NameForm key={name} name={name} />
        </Card>
        <Card title="Email">
          {includesPlan(plan, "pro") ? (
            <>
              <p className="mt-3 mb-4 text-muted">Reports are sent to {email ?? "your email"}. You can also email one from its report page.</p>
              <EmailReportsToggle initial={email_reports === true} />
            </>
          ) : (
            <p className="mt-3 text-muted">
              Email report is part of Pro.{" "}
              <Link href="/subscription" className="font-semibold text-ink underline underline-offset-4">
                See plans
              </Link>
            </p>
          )}
        </Card>
        <Card title="Account">
          <dl className="mt-1 divide-y divide-line">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-6 py-3">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 mb-5">
            <Link href="/subscription" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Change plan
            </Link>
          </p>
          <SignOutButton />
        </Card>
      </div>
    </PageShell>
  );
}
