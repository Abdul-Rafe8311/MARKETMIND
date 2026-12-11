"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Field, errorProps } from "@/components/field";
import { LoginDivider, LoginError } from "@/components/login/login-parts";
import { PhoneField, type PhoneValue } from "@/components/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { checkEmail, checkName, checkPhone, DEFAULT_COUNTRY } from "@/lib/phone";
import { GOOGLE_CLIENT_ID } from "@/lib/public-env";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { GoogleButton } from "./google-button";

type Details = { name: string; email: string; phone: PhoneValue };
type Errors = { name: string | null; email: string | null; phone: string | null };

const NO_ERRORS: Errors = { name: null, email: null, phone: null };

/** The message for one field, or null when it's fine. */
function check(field: keyof Errors, details: Details): string | null {
  const result =
    field === "name"
      ? checkName(details.name)
      : field === "email"
        ? checkEmail(details.email)
        : checkPhone(details.phone.country, details.phone.number);
  return result.ok ? null : result.error;
}

type FormState = { step: "idle" | "opening-google" | "sending" | "sent"; error: string | null };

function callbackUrl(nextPath: string): string {
  const url = new URL("/auth/callback", window.location.origin);
  url.searchParams.set("next", nextPath);
  return url.toString();
}

export function LoginForm({ nextPath, withGoogle }: { nextPath: string; withGoogle: boolean }) {
  const [details, setDetails] = useState<Details>({ name: "", email: "", phone: { country: DEFAULT_COUNTRY, number: "" } });
  const [errors, setErrors] = useState<Errors>(NO_ERRORS);
  const [state, setState] = useState<FormState>({ step: "idle", error: null });

  /** Only used until the Google client ID is set. Google names Supabase on this route. */
  async function signInThroughSupabase() {
    setState({ step: "opening-google", error: null });
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: "google",
      // Without the prompt, Google silently reuses the last account.
      options: { redirectTo: callbackUrl(nextPath), queryParams: { prompt: "select_account" } },
    });
    if (error) setState({ step: "idle", error: "Google sign-in didn't open. Use your email instead." });
  }

  const update = (patch: Partial<Details>) => setDetails((current) => ({ ...current, ...patch }));
  /** Shows a field's message once it has been left, and clears it as soon as it's fixed. */
  const validate = (field: keyof Errors) => setErrors((current) => ({ ...current, [field]: check(field, details) }));
  const clearError = (field: keyof Errors) => setErrors((current) => (current[field] ? { ...current, [field]: null } : current));

  async function sendLink(event: FormEvent) {
    event.preventDefault();
    const found: Errors = { name: check("name", details), email: check("email", details), phone: check("phone", details) };
    setErrors(found);
    if (found.name || found.email || found.phone) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    const name = checkName(details.name);
    const phone = checkPhone(details.phone.country, details.phone.number);
    if (!name.ok || !phone.ok) return;

    setState({ step: "sending", error: null });
    const { error } = await createBrowserSupabase().auth.signInWithOtp({
      email: details.email.trim(),
      // Saved on the profile when the account is created. People who already have one keep what they have.
      options: { emailRedirectTo: callbackUrl(nextPath), data: { full_name: name.value, phone: phone.value } },
    });
    if (!error) return setState({ step: "sent", error: null });
    setState({
      step: "idle",
      error:
        error.status === 429 ? "Too many emails sent. Wait a minute and try again." : "The link couldn't be sent. Check the address and try again.",
    });
  }

  if (state.step === "sent") {
    return (
      <div role="status" className="mt-8 rounded-3xl bg-shelf p-5 sm:p-6">
        <p className="type-h3">Check your inbox</p>
        <p className="mt-1 break-words">We sent a sign-in link to {details.email.trim()}. Open it in this browser.</p>
        <Button variant="outline" className="mt-4" onClick={() => setState({ step: "idle", error: null })}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {state.error && <LoginError>{state.error}</LoginError>}
      {withGoogle && GOOGLE_CLIENT_ID && <GoogleButton clientId={GOOGLE_CLIENT_ID} nextPath={nextPath} />}
      {withGoogle && !GOOGLE_CLIENT_ID && (
        <Button size="lg" className="w-full" disabled={state.step !== "idle"} onClick={signInThroughSupabase}>
          {state.step === "opening-google" ? <Busy>Opening Google</Busy> : "Continue with Google"}
        </Button>
      )}
      {withGoogle && <LoginDivider />}
      <form onSubmit={sendLink} noValidate className="space-y-4">
        <p className="font-semibold">Get a sign-in link by email</p>
        <Field id="name" label="Full name" error={errors.name}>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            value={details.name}
            onChange={(event) => {
              update({ name: event.target.value });
              clearError("name");
            }}
            onBlur={() => validate("name")}
            {...errorProps("name", errors.name)}
          />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@yourstore.com"
            value={details.email}
            onChange={(event) => {
              update({ email: event.target.value });
              clearError("email");
            }}
            onBlur={() => validate("email")}
            {...errorProps("email", errors.email)}
          />
        </Field>
        <PhoneField
          id="phone"
          value={details.phone}
          error={errors.phone}
          onChange={(phone) => {
            update({ phone });
            clearError("phone");
          }}
          onBlur={() => validate("phone")}
        />
        <Button variant={withGoogle ? "outline" : "default"} className="w-full" disabled={state.step !== "idle"}>
          {state.step === "sending" ? <Busy>Sending</Busy> : "Email me a link"}
        </Button>
      </form>
    </div>
  );
}

function Busy({ children }: { children: ReactNode }) {
  return (
    <>
      <Loader2 aria-hidden className="size-5 animate-spin" />
      {children}
    </>
  );
}
