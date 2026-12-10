import type { ReactNode } from "react";
import { PageShell } from "@/components/page-shell";
import { CONTACT_EMAIL, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PageShell>
      <h1 className="label-type text-5xl text-balance sm:text-6xl">{title}</h1>
      <p className="mt-3 text-muted">Effective {LEGAL_EFFECTIVE_DATE}</p>
      <div className="mt-10 max-w-[65ch] space-y-10">{children}</div>
    </PageShell>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="label-type text-3xl">{title}</h2>
      <div className="mt-3 space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
    </section>
  );
}

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold break-words underline underline-offset-4">
      {CONTACT_EMAIL}
    </a>
  );
}
