import type { Metadata } from "next";
import { Panel } from "@/components/app/panel";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { email, plan, created_at } = await requireProfile();
  const facts = [
    ["Email", email ?? "Not set"],
    ["Plan", PLANS[plan].name],
    ["Joined", formatDate(created_at)],
  ];
  return (
    <PageShell>
      <h1 className="label-type text-4xl sm:text-5xl">Profile</h1>
      <Panel className="mt-6 max-w-2xl">
        <dl className="divide-y divide-edge">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-6 py-3 first:pt-0">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <form action="/auth/signout" method="post" className="mt-5">
          <Button variant="outline">Sign out</Button>
        </form>
      </Panel>
    </PageShell>
  );
}
