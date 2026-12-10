import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink, LegalPage, LegalSection } from "@/components/legal-page";
import { monthlyPrice, PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using MarketMind, and how subscriptions work.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>By using MarketMind, you agree to these terms.</p>

      <LegalSection title="Reports are estimates">
        <p>
          Reports are AI-generated estimates based on public information. They can be wrong, incomplete or out of date, and
          no verdict guarantees a sale or a profit.
        </p>
        <p>
          <strong>Reports are not financial advice.</strong> Check the facts yourself before you spend money on a product.
        </p>
      </LegalSection>

      <LegalSection title="Subscriptions">
        <ul>
          <li>
            Pro costs {monthlyPrice("pro")} for {PLANS.pro.reports} reports. Max costs {monthlyPrice("max")} for{" "}
            {PLANS.max.reports} reports.
          </li>
          <li>Subscriptions renew every month until you cancel.</li>
          <li>
            You can cancel anytime: choose Manage billing on{" "}
            <Link href="/dashboard" className="underline underline-offset-4">
              your reports page
            </Link>
            . You keep your plan until the end of the month you paid for.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Fair use">
        <p>Run reports for your own product research, within your plan&apos;s monthly limit. Please don&apos;t:</p>
        <ul>
          <li>Scrape MarketMind or use bots to run reports</li>
          <li>Open extra accounts to get around report limits</li>
          <li>Break, overload or get around the security of the service</li>
          <li>Use MarketMind for anything illegal</li>
        </ul>
        <p>We may suspend accounts that abuse the service.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms? Email <ContactLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
