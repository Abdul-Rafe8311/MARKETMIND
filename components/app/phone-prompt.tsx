"use client";

import { Loader2, X } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { savePhoneAction, skipPhoneAction } from "@/app/(app)/contact-actions";
import { PhoneField, type PhoneValue } from "@/components/phone-field";
import { Button } from "@/components/ui/button";
import { DEFAULT_COUNTRY } from "@/lib/phone";

/** Asked once, after sign-in, of people who haven't given a phone number. Skipping is fine. */
export function PhonePrompt() {
  const [state, save, saving] = useActionState(savePhoneAction, { saved: false, error: null });
  const [value, setValue] = useState<PhoneValue>({ country: DEFAULT_COUNTRY, number: "" });
  const [hidden, setHidden] = useState(false);
  const [skipping, startSkip] = useTransition();

  const skip = () => {
    setHidden(true);
    startSkip(() => skipPhoneAction());
  };

  if (hidden || state.saved) return null;

  return (
    <aside
      aria-label="Add your phone number"
      className="fixed inset-x-3 bottom-3 z-40 rounded-3xl border border-line bg-paper p-5 shadow-card sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[26rem]"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="type-h3">Add your phone number</p>
        <button
          type="button"
          aria-label="Not now"
          disabled={skipping}
          onClick={skip}
          className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-shelf hover:text-ink"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <form action={save} className="mt-3 space-y-3">
        <PhoneField id="prompt-phone" value={value} error={state.error} onChange={setValue} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={saving}>
            {saving && <Loader2 aria-hidden className="size-5 animate-spin" />}
            {saving ? "Saving" : "Save number"}
          </Button>
          <Button type="button" variant="outline" disabled={skipping} onClick={skip}>
            Not now
          </Button>
        </div>
      </form>
    </aside>
  );
}
