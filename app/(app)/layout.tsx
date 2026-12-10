import type { ReactNode } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { requireProfile } from "@/lib/profile";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { plan } = await requireProfile();
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AppSidebar plan={plan} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
