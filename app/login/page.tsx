import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginLayout } from "@/components/login/login-layout";
import { LoginError } from "@/components/login/login-parts";
import { productFromPath, safeNextPath } from "@/lib/paths";
import { isGoogleEnabled } from "@/lib/supabase/google";
import { getUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Log in" };

type LoginPageProps = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);
  if (await getUser()) redirect(nextPath);
  const product = productFromPath(nextPath);

  return (
    <LoginLayout subtitle={product ? `Sign in to research ${product}.` : `Sign in or sign up. ${PLANS.free.reports} free reports a month.`}>
      {error && <LoginError>That sign-in didn&apos;t work. Send a new link, and open it in this browser.</LoginError>}
      <LoginForm nextPath={nextPath} withGoogle={await isGoogleEnabled()} />
    </LoginLayout>
  );
}
