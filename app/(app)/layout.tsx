import type { ReactNode } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { MotionProvider } from "@/components/landing/motion-provider";
import { requireProfile } from "@/lib/profile";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { plan } = await requireProfile();
  return (
    <MotionProvider>
      <div className="flex-1 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <AppSidebar plan={plan} />
        <div className="min-w-0">{children}</div>
      </div>
    </MotionProvider>
  );
}
