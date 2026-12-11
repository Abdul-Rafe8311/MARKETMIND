"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The navbar above and the footer below, on every page except the full-screen login. */
export function SiteChrome({ header, footer, children }: { header: ReactNode; footer: ReactNode; children: ReactNode }) {
  const bare = usePathname() === "/login";
  return (
    <>
      {!bare && header}
      <div className="flex-1">{children}</div>
      {!bare && footer}
    </>
  );
}
