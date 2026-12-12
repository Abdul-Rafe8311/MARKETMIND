import type { Metadata } from "next";
import { LoginLayout } from "@/components/login/login-layout";
import { LoginError } from "@/components/login/login-parts";
import { safeNextPath } from "@/lib/paths";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

type ForgotPasswordProps = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordProps) {
  const { next, error } = await searchParams;

  return (
    <LoginLayout subtitle="We'll email you a link to set a new password.">
      {error && <LoginError>That reset link didn&apos;t work. Ask for a new one, and open it in this browser.</LoginError>}
      <ForgotPasswordForm nextPath={safeNextPath(next)} />
    </LoginLayout>
  );
}
