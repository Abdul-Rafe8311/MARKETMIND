import type { ReactNode } from "react";
import { PageHero, Section } from "@/components/ui/section";
import { CONTACT_EMAIL, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main>
      <PageHero title={title} intro={`Effective ${LEGAL_EFFECTIVE_DATE}`} />
      <Section>
        <div className="max-w-[65ch] space-y-10">{children}</div>
      </Section>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="type-h3">{title}</h2>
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
