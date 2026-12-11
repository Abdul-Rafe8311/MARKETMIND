"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { FormState } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const IDLE: FormState = { status: "idle", message: "" };

type ConfirmFormProps = {
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  /** One plain sentence saying what is about to happen. Shown in the dialog. */
  describe: (data: FormData) => string;
  submitLabel: string;
  children: ReactNode;
};

/** A form that asks "are you sure?" before it saves, and says what happened after. */
export function ConfirmForm({ action, describe, submitLabel, children }: ConfirmFormProps) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [summary, setSummary] = useState("");

  useEffect(() => {
    if (state.status === "idle") return;
    dialog.current?.close();
    if (state.status === "done") form.current?.reset();
  }, [state]);

  function ask() {
    if (!form.current?.reportValidity()) return;
    setSummary(describe(new FormData(form.current)));
    dialog.current?.showModal();
  }

  return (
    <form ref={form} action={formAction} className="space-y-3">
      {children}
      <Button type="button" onClick={ask} className="rounded-lg">
        {submitLabel}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-line bg-paper p-5 text-ink shadow-lift backdrop:bg-ink/50"
      >
        <h3 id="confirm-title" className="type-h3">
          Save this change?
        </h3>
        <p className="mt-2">{summary}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="rounded-lg" onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
          <Button type="submit" className="rounded-lg" disabled={pending}>
            {pending ? "Saving" : "Save"}
          </Button>
        </div>
      </dialog>
      {state.status !== "idle" && (
        <p
          role="status"
          className={cn("rounded-lg px-3 py-2 text-sm font-semibold", state.status === "done" ? "bg-go/12 text-go" : "bg-nogo/10 text-nogo")}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
