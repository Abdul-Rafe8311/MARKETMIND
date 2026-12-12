"use client";

import { useState, type FormEvent } from "react";
import { GoogleSignIn } from "@/app/login/google-sign-in";
import { Field, errorProps } from "@/components/field";
import { Busy, CheckInbox, LoginDivider, LoginError, TextLink } from "@/components/login/login-parts";
import { PasswordField } from "@/components/login/password-field";
import { PhoneField, type PhoneValue } from "@/components/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authHref, callbackUrl, checkNewPassword, emailError, errorOf, focusFirstInvalid, PASSWORD_MIN, TOO_MANY_EMAILS } from "@/lib/auth";
import { checkName, checkPhone, DEFAULT_COUNTRY } from "@/lib/phone";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type Details = { name: string; email: string; phone: PhoneValue; password: string };
type FieldName = keyof Details;
type Errors = Partial<Record<FieldName, string | null>>;
type Method = "password" | "link";
type State = { step: "idle" | "sending" | "confirm" | "link-sent"; method?: Method; error?: string };

/** The message for one field, or null when it's fine. */
function check(field: FieldName, details: Details): string | null {
  if (field === "name") return errorOf(checkName(details.name));
  if (field === "email") return emailError(details.email);
  if (field === "phone") return errorOf(checkPhone(details.phone.country, details.phone.number));
  return errorOf(checkNewPassword(details.password));
}

function failureMessage(error: { status?: number; code?: string }, method: Method): string {
  if (error.status === 429) return TOO_MANY_EMAILS;
  if (error.code === "weak_password") return "That password is too easy to guess. Try a longer one.";
  if (method === "link") return "The link couldn't be sent. Check the address and try again.";
  // Said the same way whatever went wrong, so it doesn't tell anyone whose address has an account.
  return "Your account wasn't created. If you already have one, log in instead.";
}

export function SignupForm({ nextPath, withGoogle }: { nextPath: string; withGoogle: boolean }) {
  const [details, setDetails] = useState<Details>({ name: "", email: "", phone: { country: DEFAULT_COUNTRY, number: "" }, password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<State>({ step: "idle" });

  const update = <K extends FieldName>(field: K, value: Details[K]) => {
    setDetails((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: null }));
  };
  /** Shows a field's message once it has been left. */
  const validate = (field: FieldName) => setErrors((current) => ({ ...current, [field]: check(field, details) }));

  async function submit(method: Method) {
    const fields: FieldName[] = method === "password" ? ["name", "phone", "email", "password"] : ["name", "phone", "email"];
    const found: Errors = Object.fromEntries(fields.map((field) => [field, check(field, details)]));
    setErrors(found);
    if (fields.some((field) => found[field])) return focusFirstInvalid();
    const name = checkName(details.name);
    const phone = checkPhone(details.phone.country, details.phone.number);
    if (!name.ok || !phone.ok) return;

    setState({ step: "sending", method });
    const email = details.email.trim();
    // Saved on the profile when the account is created. People who already have one keep what they have.
    const options = { emailRedirectTo: callbackUrl(nextPath), data: { full_name: name.value, phone: phone.value } };
    const { auth } = createBrowserSupabase();

    if (method === "link") {
      const { error } = await auth.signInWithOtp({ email, options });
      return setState(error ? { step: "idle", error: failureMessage(error, method) } : { step: "link-sent" });
    }
    const { data, error } = await auth.signUp({ email, password: details.password, options });
    if (error) return setState({ step: "idle", error: failureMessage(error, method) });
    // A session comes back only when Supabase isn't asking for the email to be confirmed.
    if (data.session) return window.location.assign(nextPath);
    setState({ step: "confirm" });
  }

  function createAccount(event: FormEvent) {
    event.preventDefault();
    void submit("password");
  }

  if (state.step === "confirm" || state.step === "link-sent") {
    return (
      <CheckInbox>
        <p className="mt-1 break-words">
          {state.step === "confirm"
            ? `Open the link we sent to ${details.email.trim()} to finish signing up. Use this browser.`
            : `We sent a sign-in link to ${details.email.trim()}. Open it in this browser.`}
        </p>
        {state.step === "confirm" && (
          <p className="mt-3 text-sm text-muted">
            No email? You may already have an account. <TextLink href={authHref("/login", nextPath)}>Log in</TextLink> or{" "}
            <TextLink href={authHref("/forgot-password", nextPath)}>set a password</TextLink>.
          </p>
        )}
        <Button variant="outline" className="mt-4" onClick={() => setState({ step: "idle" })}>
          Use a different email
        </Button>
      </CheckInbox>
    );
  }

  const sending = state.step === "sending";
  return (
    <div className="mt-8 space-y-6">
      {state.error && <LoginError>{state.error}</LoginError>}
      {withGoogle && (
        <>
          <GoogleSignIn nextPath={nextPath} />
          <LoginDivider />
        </>
      )}
      <form onSubmit={createAccount} method="post" noValidate className="space-y-4">
        <Field id="name" label="Full name" error={errors.name}>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            value={details.name}
            onChange={(event) => update("name", event.target.value)}
            onBlur={() => validate("name")}
            {...errorProps("name", errors.name)}
          />
        </Field>
        <PhoneField id="phone" value={details.phone} error={errors.phone} onChange={(phone) => update("phone", phone)} onBlur={() => validate("phone")} />
        <Field id="email" label="Email" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@yourstore.com"
            value={details.email}
            onChange={(event) => update("email", event.target.value)}
            onBlur={() => validate("email")}
            {...errorProps("email", errors.email)}
          />
        </Field>
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          value={details.password}
          error={errors.password}
          onChange={(password) => update("password", password)}
        />
        <Button size="lg" className="w-full" disabled={sending}>
          {sending && state.method === "password" ? <Busy>Creating your account</Busy> : "Create account"}
        </Button>
        <Button type="button" variant="outline" className="w-full" disabled={sending} onClick={() => void submit("link")}>
          {sending && state.method === "link" ? <Busy>Sending</Busy> : "Email me a magic link"}
        </Button>
      </form>
      <p className="text-center">
        Already have an account? <TextLink href={authHref("/login", nextPath)}>Log in</TextLink>
      </p>
    </div>
  );
}
