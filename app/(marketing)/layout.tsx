import type { ReactNode } from "react";
import { MotionProvider } from "@/components/landing/motion-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <noscript>
        <style>{"[data-motion]{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <div className="night flex flex-1 flex-col bg-paper">
        <div className="flex-1">
          <SiteHeader floating />
          {children}
        </div>
        <SiteFooter />
      </div>
    </MotionProvider>
  );
}
