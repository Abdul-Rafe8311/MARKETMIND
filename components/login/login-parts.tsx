import type { ReactNode } from "react";

export function LoginDivider() {
  return (
    <p className="flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
  );
}

/** Something went wrong, said where people will see it. */
export function LoginError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-6 rounded-2xl bg-nogo/10 p-4 font-semibold text-nogo">
      {children}
    </p>
  );
}
