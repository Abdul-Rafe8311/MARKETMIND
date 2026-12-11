import Link from "next/link";
import { VerdictBadge } from "@/components/report/verdict-badge";
import { Badge } from "@/components/ui/badge";
import type { EmailStats, UserReport, StripeStatus } from "@/lib/admin/user-detail";
import { DAILY_EMAIL_LIMIT } from "@/lib/email/report-email";
import type { AdminUser } from "@/lib/admin/users";
import { PLANS } from "@/lib/plans";
import { formatCount, formatDate } from "@/lib/utils";
import { ADMIN_CARD } from "./admin-ui";

function Facts({ title, facts }: { title: string; facts: [string, React.ReactNode][] }) {
  return (
    <section className={ADMIN_CARD}>
      <h2 className="type-h3">{title}</h2>
      <dl className="mt-3 divide-y divide-line">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ProfileFacts({ user }: { user: AdminUser }) {
  return (
    <Facts
      title="Profile"
      facts={[
        ["Email", user.email ?? "No email"],
        ["Name", user.name ?? "None"],
        ["Phone", user.phone ?? "None"],
        ["Signs in with", user.signIn],
        ["Joined", formatDate(user.joined)],
        ["Last active", user.lastActive ? formatDate(user.lastActive) : "Never"],
        ["Admin", user.isAdmin ? "Yes" : "No"],
      ]}
    />
  );
}

export function PlanFacts({ user }: { user: AdminUser }) {
  const { override } = user;
  return (
    <Facts
      title="Plan and usage"
      facts={[
        [
          "Plan now",
          <Badge key="plan" tone="brand" className="rounded-lg px-2.5 py-0.5">
            {PLANS[user.plan].name}
          </Badge>,
        ],
        ["Stripe says", PLANS[user.stripePlan].name],
        [
          "Set by hand",
          override
            ? `${PLANS[override.plan].name}${override.until ? ` until ${formatDate(override.until)}` : ", no end date"}${override.note ? `. ${override.note}` : ""}`
            : "No",
        ],
        ["Used this month", `${formatCount(user.usedThisMonth)} of ${formatCount(user.limitThisMonth)}`],
        ["Extra reports this month", formatCount(user.bonusThisMonth)],
        ["Total reports", formatCount(user.totalReports)],
      ]}
    />
  );
}

export function StripeFacts({ customerId, status }: { customerId: string | null; status: StripeStatus }) {
  return (
    <section className={ADMIN_CARD}>
      <h2 className="type-h3">Stripe</h2>
      {status.kind === "none" && <p className="mt-3 text-muted">No Stripe customer. This person has never paid.</p>}
      {status.kind === "error" && <p className="mt-3">Couldn&apos;t reach Stripe just now. Reload to try again.</p>}
      {status.kind === "found" && (
        <>
          <p className="mt-3 text-sm text-muted break-all">Customer {customerId}</p>
          {status.subscriptions.length === 0 && <p className="mt-3">No subscriptions.</p>}
          <ul className="mt-3 divide-y divide-line">
            {status.subscriptions.map((subscription, index) => (
              <li key={index} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span className="font-semibold">
                  {PLANS[subscription.plan].name}, {subscription.status.replace("_", " ")}
                </span>
                <span className="text-muted">
                  {subscription.renews ? `${subscription.ends ? "Ends" : "Renews"} ${formatDate(subscription.renews)}` : "No date"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function UserReports({ reports }: { reports: UserReport[] }) {
  return (
    <section className={ADMIN_CARD}>
      <h2 className="type-h3">Reports</h2>
      {reports.length === 0 ? (
        <p className="mt-3 text-muted">No reports yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Product
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Verdict
                </th>
                <th scope="col" className="py-2 font-semibold">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {reports.map(({ id, title, verdict, status, createdAt }) => (
                <tr key={id}>
                  <td className="py-2.5 pr-4 font-semibold">{title}</td>
                  <td className="py-2.5 pr-4">
                    {verdict ? (
                      <VerdictBadge verdict={verdict} score={null} />
                    ) : (
                      <span className="text-muted">{status === "running" ? "Running" : "Failed"}</span>
                    )}
                  </td>
                  <td className="py-2.5 whitespace-nowrap">{formatDate(createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function BackToUsers() {
  return (
    <Link href="/admin" className="inline-flex min-h-11 items-center underline underline-offset-4">
      All users
    </Link>
  );
}

export function EmailFacts({ stats }: { stats: EmailStats }) {
  return (
    <Facts
      title="Email"
      facts={[
        ["Sent in the last 24 hours", `${formatCount(stats.last24Hours)} of ${formatCount(DAILY_EMAIL_LIMIT)}`],
        ["Sent in total", formatCount(stats.total)],
      ]}
    />
  );
}
