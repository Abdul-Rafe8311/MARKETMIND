import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-12 w-full min-w-0 rounded-full border border-ink/30 bg-paper px-5 text-base text-ink transition-colors placeholder:text-muted hover:border-ink",
        className,
      )}
      {...props}
    />
  );
}
