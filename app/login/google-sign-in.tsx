"use client";

import { useState } from "react";
import { Busy, LoginError } from "@/components/login/login-parts";
import { Button } from "@/components/ui/button";
import { callbackUrl } from "@/lib/auth";
import { GOOGLE_CLIENT_ID } from "@/lib/public-env";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { GoogleButton } from "./google-button";

/** "Continue with Google", for the sign-up and log-in pages. */
export function GoogleSignIn({ nextPath }: { nextPath: string }) {
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);

  if (GOOGLE_CLIENT_ID) return <GoogleButton clientId={GOOGLE_CLIENT_ID} nextPath={nextPath} />;

  /** Only used until the Google client ID is set. Google names Supabase on this route. */
  async function signInThroughSupabase() {
    setOpening(true);
    setFailed(false);
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: "google",
      // Without the prompt, Google silently reuses the last account.
      options: { redirectTo: callbackUrl(nextPath), queryParams: { prompt: "select_account" } },
    });
    if (!error) return;
    setOpening(false);
    setFailed(true);
  }

  return (
    <>
      {failed && <LoginError>Google sign-in didn&apos;t open. Use your email instead.</LoginError>}
      <Button type="button" size="lg" className="w-full" disabled={opening} onClick={signInThroughSupabase}>
        {opening ? <Busy>Opening Google</Busy> : "Continue with Google"}
      </Button>
    </>
  );
}
