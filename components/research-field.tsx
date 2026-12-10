import type { ComponentProps } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export const EXAMPLE_PRODUCTS = ["ice roller", "dog car seat", "posture corrector"];

type ResearchFieldProps = Omit<ComponentProps<"input">, "id" | "name" | "type"> & { busy?: boolean };

/** The product box. Works inside a plain form or a scripted one. */
export function ResearchField({ busy = false, disabled = false, ...input }: ResearchFieldProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <label htmlFor="q" className="sr-only">
        Product name or link
      </label>
      <Input
        id="q"
        name="q"
        required
        minLength={2}
        maxLength={500}
        placeholder="Product name or link"
        readOnly={busy}
        {...input}
      />
      <Button className="min-h-12 sm:px-7" disabled={disabled || busy}>
        {busy ? "Starting" : "Research it"}
      </Button>
    </div>
  );
}
