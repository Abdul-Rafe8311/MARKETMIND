"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { createNonce } from "@/lib/nonce";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

/** Google's largest button is 40px tall and 400px wide. This makes it easier to see and tap. */
const SCALE = 1.2;
const MAX_BUTTON_WIDTH = 400;

type Status = "loading" | "ready" | "signing-in" | "blocked" | "failed";

const MESSAGES: Record<Exclude<Status, "loading" | "ready">, string> = {
  "signing-in": "Signing you in",
  blocked: "Google sign-in didn't load. Use your email instead.",
  failed: "Google sign-in didn't work. Try again, or use your email.",
};

/** Google's own button and One Tap. Google names our site, because the sign-in never leaves it. */
export function GoogleButton({ clientId, nextPath }: { clientId: string; nextPath: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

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
      shape: "pill",
      text: "continue_with",
      width: Math.min(MAX_BUTTON_WIDTH, container.current.clientWidth),
    });
    setStatus((current) => (current === "loading" ? "ready" : current));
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
      <div className="relative h-12" hidden={status === "blocked"}>
        {status === "loading" && <Skeleton className="absolute inset-0 rounded-full" />}
        {/* Google's button is light. In a dark page the browser would box it in white. */}
        <div
          ref={container}
          className={cn("origin-top-left", status === "signing-in" && "pointer-events-none opacity-50")}
          style={{ colorScheme: "light", scale: SCALE, width: `${100 / SCALE}%` }}
        />
      </div>
      {status !== "loading" && status !== "ready" && (
        <p role={status === "signing-in" ? "status" : "alert"} className={cn("mt-3", status !== "signing-in" && "font-semibold text-nogo")}>
          {MESSAGES[status]}
        </p>
      )}
    </div>
  );
}
