import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginLayout } from "@/components/login/login-layout";
import { productFromPath, safeNextPath } from "@/lib/paths";
import { PLANS } from "@/lib/plans";
import { isGoogleEnabled } from "@/lib/supabase/google";
import { getUser } from "@/lib/supabase/server";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const nextPath = safeNextPath((await searchParams).next);
  if (await getUser()) redirect(nextPath);
  const product = productFromPath(nextPath);

  return (
    <LoginLayout subtitle={product ? `Sign up to research ${product}.` : `Create your account. ${PLANS.free.reports} free reports a month.`}>
      <SignupForm nextPath={nextPath} withGoogle={await isGoogleEnabled()} />
    </LoginLayout>
  );
}
