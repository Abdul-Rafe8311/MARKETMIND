import type { Metadata } from "next";
import { ContactLink, LegalPage, LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What MarketMind collects, who it's shared with, and how to have it deleted.",
};

const PROVIDERS = [
  { name: "Supabase", job: "handles sign-in and stores your account, searches and reports" },
  { name: "Vercel", job: "hosts the site" },
  { name: "Stripe", job: "takes payments and manages subscriptions" },
  { name: "Groq", job: "runs the AI that analyzes your search and writes your report" },
  { name: "Serper", job: "searches Google Shopping for the product" },
  { name: "Tavily", job: "searches the web for reviews and opinions" },
  { name: "Apify", job: "collects public marketplace and social media listings" },
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection title="What we collect">
        <ul>
          <li>
            <strong>Your email and name,</strong> when you sign in with Google or email. Email sign-in gives us only your
            email address.
          </li>
          <li>
            <strong>Your searches:</strong> the product names and links you enter.
          </li>
          <li>
            <strong>Your reports,</strong> so you can come back to them.
          </li>
        </ul>
        <p>We also use cookies to keep you signed in.</p>
      </LegalSection>

      <LegalSection title="How we use it">
        <p>We use this information to sign you in, research your products, save your reports and manage your plan.</p>
        <p>
          <strong>We don&apos;t sell your data.</strong>
        </p>
      </LegalSection>

      <LegalSection title="Payments">
        <p>Stripe handles all payments. We never see or store your card details.</p>
      </LegalSection>

      <LegalSection title="Who we share it with">
        <p>These companies help us run MarketMind, and each gets only what it needs for its job:</p>
        <ul>
          {PROVIDERS.map(({ name, job }) => (
            <li key={name}>
              <strong>{name}</strong> {job}.
            </li>
          ))}
        </ul>
        <p>Groq, Serper, Tavily and Apify get your product search, but not your name or email.</p>
      </LegalSection>

      <LegalSection title="Deleting your data">
        <p>
          To have your account and data deleted, email <ContactLink /> from the address you sign in with.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
