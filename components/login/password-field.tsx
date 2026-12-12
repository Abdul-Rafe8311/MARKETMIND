"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Field, errorProps } from "@/components/field";
import { Input } from "@/components/ui/input";
import { PASSWORD_MAX } from "@/lib/auth";

/** A password box with an eye that shows or hides what was typed. */
export function PasswordField({
  label,
  autoComplete,
  value,
  error,
  hint,
  onChange,
  onBlur,
}: {
  label: string;
  autoComplete: "current-password" | "new-password";
  value: string;
  error?: string | null;
  hint?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Field id="password" label={label} error={error} hint={hint}>
      <div className="relative">
        <Input
          id="password"
          name="password"
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          maxLength={PASSWORD_MAX}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className={error ? "border-nogo pr-14" : "pr-14"}
          {...errorProps("password", error)}
        />
        <button
          type="button"
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-1 my-auto grid size-11 place-items-center rounded-full text-muted hover:text-ink"
        >
          {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      </div>
    </Field>
  );
}
