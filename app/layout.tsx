import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/landing/motion-provider";
import { SiteChrome } from "@/components/site-chrome";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "MarketMind: should you sell it?", template: "%s | MarketMind" },
  description:
    "Type a product. Four AI agents check competitors, prices and customer complaints, then tell you whether to sell it.",
};

/** Every page has the same navbar and footer, except the login. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col">
        <noscript>
          <style>{"[data-motion]{opacity:1!important;transform:none!important;filter:none!important}"}</style>
        </noscript>
        <MotionProvider>
          <SiteChrome header={<SiteHeader />} footer={<SiteFooter />}>
            {children}
          </SiteChrome>
        </MotionProvider>
      </body>
    </html>
  );
}
