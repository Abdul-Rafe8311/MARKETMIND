"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const FULL_SCREEN = ["/login", "/signup", "/forgot-password", "/reset-password"];

/** The navbar above and the footer below, on every page except the full-screen sign-in pages. */
export function SiteChrome({ header, footer, children }: { header: ReactNode; footer: ReactNode; children: ReactNode }) {
  const bare = FULL_SCREEN.includes(usePathname());
  return (
    <>
      {!bare && header}
      <div className="flex-1">{children}</div>
      {!bare && footer}
    </>
  );
}
