import "server-only";
import { Resend } from "resend";
import { optionalServerEnv } from "@/lib/env";

export type Message = { to: string; subject: string; html: string; text: string };
/** "skipped" means email isn't set up on this site, which is a choice and not a failure. */
export type Delivery = "sent" | "skipped";

// Never on the live site, where a test mode would quietly swallow real emails.
const isMockMode = () => process.env.MOCK_MODE === "true" && process.env.VERCEL_ENV !== "production";

/** The only place that talks to Resend. Server-side only: the key never leaves here. */
export async function deliver({ to, subject, html, text }: Message): Promise<Delivery> {
  if (isMockMode()) {
    console.log(`[mock mode] Not sending an email. Subject: ${subject}`);
    return "sent";
  }
  const key = optionalServerEnv("RESEND_API_KEY");
  const from = optionalServerEnv("EMAIL_FROM");
  if (!key || !from) {
    console.error("Email skipped: RESEND_API_KEY or EMAIL_FROM is not set. Add both (see .env.example) to send reports by email.");
    return "skipped";
  }
  const { error } = await new Resend(key).emails.send({ from, to, subject, html, text });
  if (error) throw new Error(`Resend refused the email: ${error.name}`);
  return "sent";
}
