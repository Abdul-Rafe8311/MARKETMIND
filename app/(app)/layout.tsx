import type { ReactNode } from "react";
import { AppNav } from "@/components/app/app-nav";
import { requireProfile } from "@/lib/profile";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { plan } = await requireProfile();
  return (
    <div className="tone-blush -mt-18 min-h-dvh pt-18">
      <div className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:pl-6">
        <AppNav plan={plan} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
