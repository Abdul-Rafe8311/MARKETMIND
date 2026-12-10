import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageShell({ className, children }: { className?: string; children: ReactNode }) {
  return <main className={cn("mx-auto animate-appear max-w-[1080px] px-4 pt-8 pb-20 sm:px-6", className)}>{children}</main>;
}
