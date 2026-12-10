import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex-1">
        <SiteHeader />
        {children}
      </div>
      <SiteFooter />
    </>
  );
}
