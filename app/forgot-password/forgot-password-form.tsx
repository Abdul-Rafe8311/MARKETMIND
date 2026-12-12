"use client";

import { useState, type FormEvent } from "react";
import { Field, errorProps } from "@/components/field";
import { Busy, CheckInbox, LoginError, TextLink } from "@/components/login/login-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authHref, emailError, focusFirstInvalid, resetRedirectUrl, TOO_MANY_EMAILS } from "@/lib/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function ForgotPasswordForm({ nextPath }: { nextPath: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "sending" | "sent">("idle");

  async function sendReset(event: FormEvent) {
    event.preventDefault();
    const found = emailError(email);
    setError(found);
    if (found) return focusFirstInvalid();

    setStep("sending");
    setFailure(null);
    const result = await createBrowserSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: resetRedirectUrl() });
    if (!result.error) return setStep("sent");
    setStep("idle");
    setFailure(result.error.status === 429 ? TOO_MANY_EMAILS : "The email couldn't be sent. Try again in a moment.");
  }

  const back = (
    <p className="text-center">
      <TextLink href={authHref("/login", nextPath)}>Back to log in</TextLink>
    </p>
  );

  if (step === "sent") {
    return (
      <>
        <CheckInbox>
          <p className="mt-1 break-words">
            If {email.trim()} has an account, a link to set a new password is on its way. Open it in this browser.
          </p>
        </CheckInbox>
        <div className="mt-6">{back}</div>
      </>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {failure && <LoginError>{failure}</LoginError>}
      <form onSubmit={sendReset} method="post" noValidate className="space-y-4">
        <Field id="email" label="Email" error={error}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@yourstore.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            {...errorProps("email", error)}
          />
        </Field>
        <Button size="lg" className="w-full" disabled={step === "sending"}>
          {step === "sending" ? <Busy>Sending</Busy> : "Send reset link"}
        </Button>
      </form>
      {back}
    </div>
  );
}
