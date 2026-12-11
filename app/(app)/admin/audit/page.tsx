import type { Metadata } from "next";
import Link from "next/link";
import { ADMIN_CARD } from "@/components/admin/admin-ui";
import { PageShell } from "@/components/page-shell";
import { AUDIT_SHOWN, loadAudit } from "@/lib/admin/audit";

export const metadata: Metadata = { title: "Audit log" };

const stamp = (iso: string): string =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });

export default async function AuditPage() {
  const entries = await loadAudit();
  return (
    <PageShell className="max-w-[1280px]">
      <h1 className="type-h1">Audit log</h1>
      <p className="mt-3 max-w-[60ch] text-muted">The last {AUDIT_SHOWN} changes made by hand: plans, usage resets and added reports.</p>
      <section className={`${ADMIN_CARD} mt-6 p-0`}>
        {entries.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted">Nothing has been changed by hand yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <caption className="sr-only">Admin changes, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  {["When", "Admin", "User", "Action", "Change", "Note"].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {entries.map((entry) => (
                  <tr key={entry.id} className="align-top hover:bg-shelf">
                    <td className="px-4 py-3 whitespace-nowrap">{stamp(entry.at)}</td>
                    <td className="px-4 py-3 break-all">{entry.admin}</td>
                    <td className="px-4 py-3 break-all">
                      {entry.userId ? (
                        <Link href={`/admin/users/${entry.userId}`} className="underline underline-offset-4">
                          {entry.user}
                        </Link>
                      ) : (
                        entry.user
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{entry.action}</td>
                    <td className="px-4 py-3">{entry.change}</td>
                    <td className="px-4 py-3">{entry.note ?? <span className="text-muted">None</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageShell>
  );
}
