"use client";

import { useState, type FormEvent } from "react";
import { Field, errorProps } from "@/components/field";
import { Busy, LoginDivider, LoginError, TextLink } from "@/components/login/login-parts";
import { PasswordField } from "@/components/login/password-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authHref, emailError, focusFirstInvalid, TOO_MANY_TRIES, WRONG_LOGIN } from "@/lib/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { GoogleSignIn } from "./google-sign-in";

type Errors = { email: string | null; password: string | null };

function loginMessage(error: { status?: number; code?: string }): string {
  if (error.status === 429) return TOO_MANY_TRIES;
  // Supabase says this only when the password was right, so it gives nothing away.
  if (error.code === "email_not_confirmed") return "Confirm your email first. Open the link we sent when you signed up.";
  if (error.status === 400) return WRONG_LOGIN;
  return "Log in didn't work. Check your connection and try again.";
}

export function LoginForm({ nextPath, withGoogle }: { nextPath: string; withGoogle: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({ email: null, password: null });
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function logIn(event: FormEvent) {
    event.preventDefault();
    const found: Errors = { email: emailError(email), password: password ? null : "Enter your password." };
    setErrors(found);
    if (found.email || found.password) return focusFirstInvalid();

    setSending(true);
    setFailure(null);
    const { error } = await createBrowserSupabase().auth.signInWithPassword({ email: email.trim(), password });
    // A full page load, so nothing from an earlier visitor stays in memory.
    if (!error) return window.location.assign(nextPath);
    setSending(false);
    setFailure(loginMessage(error));
  }

  return (
    <div className="mt-8 space-y-6">
      {failure && <LoginError>{failure}</LoginError>}
      <form onSubmit={logIn} method="post" noValidate className="space-y-4">
        <Field id="email" label="Email" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@yourstore.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: null }));
            }}
            {...errorProps("email", errors.email)}
          />
        </Field>
        <div>
          <PasswordField
            label="Password"
            autoComplete="current-password"
            value={password}
            error={errors.password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: null }));
            }}
          />
          <p className="mt-2 text-right text-sm">
            <TextLink href={authHref("/forgot-password", nextPath)}>Forgot password?</TextLink>
          </p>
        </div>
        <Button size="lg" className="w-full" disabled={sending}>
          {sending ? <Busy>Logging in</Busy> : "Log in"}
        </Button>
      </form>
      {withGoogle && (
        <>
          <LoginDivider />
          <GoogleSignIn nextPath={nextPath} />
        </>
      )}
      <p className="text-center">
        New here? <TextLink href={authHref("/signup", nextPath)}>Sign up</TextLink>
      </p>
    </div>
  );
}
