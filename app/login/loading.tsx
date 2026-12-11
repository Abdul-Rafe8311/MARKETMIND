import { LoginLayout } from "@/components/login/login-layout";
import { LoginDivider } from "@/components/login/login-parts";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoginLayout subtitle="Getting sign-in ready.">
      <div role="status" aria-label="Loading" className="mt-8 space-y-6">
        <Skeleton className="h-12 rounded-full" />
        <LoginDivider />
        <Skeleton className="h-12 rounded-full" />
        <Skeleton className="h-11 rounded-full" />
      </div>
    </LoginLayout>
  );
}
