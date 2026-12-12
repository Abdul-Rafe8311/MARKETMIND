import { Loader2 } from "lucide-react";
import Link from "next/link";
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

export function Busy({ children }: { children: ReactNode }) {
  return (
    <>
      <Loader2 aria-hidden className="size-5 animate-spin" />
      {children}
    </>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-brand underline underline-offset-4">
      {children}
    </Link>
  );
}

/** Says an email is on its way, in place of the form. */
export function CheckInbox({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mt-8 rounded-3xl bg-shelf p-5 sm:p-6">
      <p className="type-h3">Check your inbox</p>
      {children}
    </div>
  );
}
