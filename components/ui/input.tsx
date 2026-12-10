import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-12 w-full min-w-0 rounded-lg border-2 border-ink bg-paper px-4 text-base text-ink transition-shadow placeholder:text-muted",
        className,
      )}
      {...props}
    />
  );
}
