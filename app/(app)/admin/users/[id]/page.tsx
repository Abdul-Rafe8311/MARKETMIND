import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackToUsers, EmailFacts, PlanFacts, ProfileFacts, StripeFacts, UserReports } from "@/components/admin/user-panels";
import { PlanControl, UsageControls } from "@/components/admin/user-controls";
import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { loadAdminUser, loadEmailStats, loadStripeStatus, loadUserReports } from "@/lib/admin/user-detail";

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await loadAdminUser((await params).id);
  if (!user) notFound();
  return (
    <PageShell className="max-w-[1280px]">
      <BackToUsers />
      <h1 className="type-h1 mt-2 break-all">{user.email ?? "No email"}</h1>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ProfileFacts user={user} />
        <PlanFacts user={user} />
        <Suspense fallback={<Skeleton className="h-40 rounded-lg" />}>
          <Stripe customerId={user.stripeCustomerId} />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-32 rounded-lg" />}>
          <Emails userId={user.id} />
        </Suspense>
        <PlanControl userId={user.id} email={user.email ?? "this user"} plan={user.plan} />
        <div className="lg:col-span-2">
          <UsageControls userId={user.id} email={user.email ?? "this user"} />
        </div>
        <div className="lg:col-span-2">
          <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
            <Reports userId={user.id} />
          </Suspense>
        </div>
      </div>
    </PageShell>
  );
}

async function Emails({ userId }: { userId: string }) {
  return <EmailFacts stats={await loadEmailStats(userId)} />;
}

async function Stripe({ customerId }: { customerId: string | null }) {
  return <StripeFacts customerId={customerId} status={await loadStripeStatus(customerId)} />;
}

async function Reports({ userId }: { userId: string }) {
  return <UserReports reports={await loadUserReports(userId)} />;
}
