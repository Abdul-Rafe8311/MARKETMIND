"use client";

import { useState, type FormEvent } from "react";
import { Busy, LoginError, TextLink } from "@/components/login/login-parts";
import { PasswordField } from "@/components/login/password-field";
import { Button } from "@/components/ui/button";
import { checkNewPassword, errorOf, focusFirstInvalid, PASSWORD_MIN } from "@/lib/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";

function failureMessage(code: string | undefined): string {
  if (code === "same_password") return "That's your current password. Choose a different one.";
  if (code === "weak_password") return "That password is too easy to guess. Try a longer one.";
  return "Your password wasn't saved. Try again, or ask for a new reset link.";
}

export function ResetPasswordForm({ email }: { email: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    const found = errorOf(checkNewPassword(password));
    setError(found);
    if (found) return focusFirstInvalid();

    setSaving(true);
    setFailure(null);
    const result = await createBrowserSupabase().auth.updateUser({ password });
    if (!result.error) return window.location.assign("/dashboard");
    setSaving(false);
    setFailure(failureMessage(result.error.code));
  }

  return (
    <div className="mt-8 space-y-6">
      {failure && <LoginError>{failure}</LoginError>}
      <form onSubmit={save} method="post" noValidate className="space-y-4">
        {/* Tells password managers whose password this is. */}
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          value={password}
          error={error}
          onChange={(value) => {
            setPassword(value);
            setError(null);
          }}
        />
        <Button size="lg" className="w-full" disabled={saving}>
          {saving ? <Busy>Saving</Busy> : "Save password"}
        </Button>
      </form>
      <p className="text-center">
        <TextLink href="/forgot-password">Send a new reset link</TextLink>
      </p>
    </div>
  );
}
