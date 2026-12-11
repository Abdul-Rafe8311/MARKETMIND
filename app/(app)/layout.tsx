import { Suspense, type ReactNode } from "react";
import { AppNav } from "@/components/app/app-nav";
import { PhonePrompt } from "@/components/app/phone-prompt";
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
      <Suspense fallback={null}>
        <AskForPhone />
      </Suspense>
    </div>
  );
}

async function NavWithPlan() {
  const { plan, is_admin } = await requireProfile();
  return <AppNav plan={plan} admin={is_admin} />;
}

/** Only when the phone is missing (null, not unknown) and the question hasn't been skipped. */
async function AskForPhone() {
  const { phone, phone_prompt_skipped } = await requireProfile();
  return phone === null && phone_prompt_skipped === false ? <PhonePrompt /> : null;
}
