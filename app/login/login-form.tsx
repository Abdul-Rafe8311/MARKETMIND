"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { LoginDivider, LoginError } from "@/components/login/login-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GOOGLE_CLIENT_ID } from "@/lib/public-env";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { GoogleButton } from "./google-button";

type FormState = { step: "idle" | "opening-google" | "sending" | "sent"; error: string | null };

function callbackUrl(nextPath: string): string {
  const url = new URL("/auth/callback", window.location.origin);
  url.searchParams.set("next", nextPath);
  return url.toString();
}

export function LoginForm({ nextPath, withGoogle }: { nextPath: string; withGoogle: boolean }) {
  const [email, setEmail] = useState("");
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

  async function sendLink(event: FormEvent) {
    event.preventDefault();
    setState({ step: "sending", error: null });
    const { error } = await createBrowserSupabase().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callbackUrl(nextPath) },
    });
    if (!error) return setState({ step: "sent", error: null });
    setState({
      step: "idle",
      error:
        error.status === 429
          ? "Too many emails sent. Wait a minute and try again."
          : "The link couldn't be sent. Check the address and try again.",
    });
  }

  if (state.step === "sent") {
    return (
      <div role="status" className="mt-8 rounded-3xl bg-shelf p-5 sm:p-6">
        <p className="type-h3">Check your inbox</p>
        <p className="mt-1 break-words">We sent a sign-in link to {email}. Open it in this browser.</p>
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
      <form onSubmit={sendLink} className="space-y-3">
        <label htmlFor="email" className="block font-semibold">
          Get a sign-in link by email
        </label>
        <Input
          id="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@yourstore.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
