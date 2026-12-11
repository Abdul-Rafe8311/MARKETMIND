"use client";

import { useState } from "react";
import { addReportsAction, resetUsageAction, setPlanAction } from "@/app/(app)/admin/actions";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { ADMIN_CARD, ADMIN_FIELD } from "./admin-ui";
import { ConfirmForm } from "./confirm-form";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

const PLAN_CHOICES = (["free", "pro", "max"] as const).map((plan) => ({ value: plan, label: PLANS[plan].name }));

export function PlanControl({ userId, email, plan }: { userId: string; email: string; plan: Plan }) {
  const [choice, setChoice] = useState<Plan | "none">(plan);
  return (
    <section className={ADMIN_CARD}>
      <h2 className="type-h3">Change subscription</h2>
      <p className="mt-1 mb-4 text-sm text-muted">Sets the plan by hand. It beats what Stripe says until you remove it or it ends.</p>
      <ConfirmForm
        action={setPlanAction}
        submitLabel="Save plan"
        describe={(data) =>
          data.get("plan") === "none"
            ? `Remove the manual plan for ${email}. They go back to the plan Stripe says.`
            : `Set ${email} to ${PLANS[data.get("plan") as Plan].name}${data.get("until") ? ` until ${data.get("until")}` : " with no end date"}.`
        }
      >
        <input type="hidden" name="userId" value={userId} />
        <Field label="Plan">
          <select name="plan" value={choice} onChange={(event) => setChoice(event.target.value as Plan | "none")} className={ADMIN_FIELD}>
            {PLAN_CHOICES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="none">Remove the manual plan</option>
          </select>
        </Field>
        {choice !== "none" && (
          <Field label="Ends on (optional)" hint="Leave empty to keep it until you remove it.">
            <input type="date" name="until" className={ADMIN_FIELD} />
          </Field>
        )}
        <Field label={choice === "none" ? "Note (optional)" : "Note (required)"}>
          <textarea name="note" rows={2} maxLength={500} required={choice !== "none"} className={`${ADMIN_FIELD} py-2`} />
        </Field>
      </ConfirmForm>
    </section>
  );
}

export function UsageControls({ userId, email }: { userId: string; email: string }) {
  return (
    <section className={ADMIN_CARD}>
      <h2 className="type-h3">Reports this month</h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <ConfirmForm action={resetUsageAction} submitLabel="Reset monthly usage" describe={() => `Set this month's usage for ${email} back to zero.`}>
          <input type="hidden" name="userId" value={userId} />
          <Field label="Note (optional)">
            <input name="note" maxLength={500} className={ADMIN_FIELD} />
          </Field>
        </ConfirmForm>
        <ConfirmForm
          action={addReportsAction}
          submitLabel="Add reports"
          describe={(data) => `Add ${data.get("count")} reports for ${email}. They end with the month.`}
        >
          <input type="hidden" name="userId" value={userId} />
          <Field label="Extra reports">
            <input type="number" name="count" min={1} max={500} step={1} required defaultValue={5} className={ADMIN_FIELD} />
          </Field>
          <Field label="Note (optional)">
            <input name="note" maxLength={500} className={ADMIN_FIELD} />
          </Field>
        </ConfirmForm>
      </div>
    </section>
  );
}
