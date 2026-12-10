"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { createNonce } from "@/lib/nonce";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const MAX_BUTTON_WIDTH = 400;

type Status = "ready" | "signing-in" | "blocked" | "failed";

const MESSAGES: Record<Exclude<Status, "ready">, string> = {
  "signing-in": "Signing you in",
  blocked: "Google sign-in didn't load. Use your email instead.",
  failed: "Google sign-in didn't work. Try again, or use your email.",
};

/** Google's own button and One Tap. Google names our site, because the sign-in never leaves it. */
export function GoogleButton({ clientId, nextPath }: { clientId: string; nextPath: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("ready");

  useEffect(() => () => window.google?.accounts.id.cancel(), []);

  async function showButton() {
    const { nonce, hashed } = await createNonce();
    const google = window.google?.accounts.id;
    if (!google || !container.current) return;

    google.initialize({
      client_id: clientId,
      nonce: hashed,
      callback: ({ credential }) => void signIn(credential, nonce),
      use_fedcm_for_prompt: true,
    });
    container.current.replaceChildren();
    google.renderButton(container.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      width: Math.min(MAX_BUTTON_WIDTH, container.current.clientWidth),
    });
    google.prompt();
  }

  async function signIn(token: string, nonce: string) {
    setStatus("signing-in");
    const { error } = await createBrowserSupabase().auth.signInWithIdToken({ provider: "google", token, nonce });
    // A full page load, so nothing from an earlier visitor stays in memory.
    if (!error) return window.location.assign(nextPath);
    console.error("Google sign-in failed:", error.message);
    setStatus("failed");
    // A nonce is for one attempt only.
    await showButton();
  }

  return (
    <div>
      <Script src="https://accounts.google.com/gsi/client" onReady={() => void showButton()} onError={() => setStatus("blocked")} />
      <div ref={container} className="min-h-11" hidden={status === "blocked"} />
      {status !== "ready" && (
        <p role={status === "signing-in" ? "status" : "alert"} className={status === "signing-in" ? "" : "text-nogo"}>
          {MESSAGES[status]}
        </p>
      )}
    </div>
  );
}
