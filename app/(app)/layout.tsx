import { Suspense, type ReactNode } from "react";
import { AppNav } from "@/components/app/app-nav";
import { requireProfile } from "@/lib/profile";

/** The menu shows at once. Which plan you're on fills in when it loads. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="tone-blush -mt-18 min-h-dvh pt-18">
      <div className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:pl-6">
        <Suspense fallback={<AppNav />}>
          <NavWithPlan />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

async function NavWithPlan() {
  const { plan, is_admin } = await requireProfile();
  return <AppNav plan={plan} admin={is_admin} />;
}
