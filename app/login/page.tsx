import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginLayout } from "@/components/login/login-layout";
import { LoginError } from "@/components/login/login-parts";
import { productFromPath, safeNextPath } from "@/lib/paths";
import { isGoogleEnabled } from "@/lib/supabase/google";
import { getUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

type LoginPageProps = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);
  if (await getUser()) redirect(nextPath);
  const product = productFromPath(nextPath);

  return (
    <LoginLayout subtitle={product ? `Log in to research ${product}.` : "Log in to your account."}>
      {error && <LoginError>That sign-in didn&apos;t work. Open emailed links in the browser you asked from, or log in below.</LoginError>}
      <LoginForm nextPath={nextPath} withGoogle={await isGoogleEnabled()} />
    </LoginLayout>
  );
}
