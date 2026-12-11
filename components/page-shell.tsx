import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The room around a page that has no bands. Clears the footer's rounded top. */
export function PageShell({ className, children }: { className?: string; children: ReactNode }) {
  return <main className={cn("mx-auto w-full max-w-[1080px] animate-appear px-4 pt-8 pb-32 sm:px-6 sm:pt-12", className)}>{children}</main>;
}
