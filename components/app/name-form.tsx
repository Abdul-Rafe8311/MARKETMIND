"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const MAX_LENGTH = 80;

type Saving = "idle" | "busy" | "saved" | "failed";

export function NameForm({ name }: { name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState<Saving>("idle");
  const trimmed = value.trim();

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving("busy");
    // Not full_name: signing in with Google would put its own back.
    const { error } = await createBrowserSupabase().auth.updateUser({ data: { display_name: trimmed } });
    setSaving(error ? "failed" : "saved");
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={save}>
      <label htmlFor="name" className="mb-2 block font-semibold">
        Name
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="name"
          autoComplete="name"
          maxLength={MAX_LENGTH}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setSaving("idle");
          }}
        />
        <Button variant="ticket" className="min-h-12" disabled={saving === "busy" || !trimmed || trimmed === name}>
          {saving === "busy" ? "Saving" : "Save changes"}
        </Button>
      </div>
      <p role="status" className="mt-2 min-h-6 text-sm">
        {saving === "saved" && <span className="text-go">Changes saved</span>}
        {saving === "failed" && <span className="text-nogo">Your name wasn&apos;t saved. Check your connection and try again.</span>}
      </p>
    </form>
  );
}
