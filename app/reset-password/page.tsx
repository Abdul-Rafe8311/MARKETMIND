import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginLayout } from "@/components/login/login-layout";
import { getUser } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Set a new password" };

/** The reset link signs the person in on its way here. Without that, there is no password to change. */
export default async function ResetPasswordPage() {
  const user = await getUser();
  if (!user) redirect("/forgot-password?error=expired");

  return (
    <LoginLayout subtitle={`Set a new password for ${user.email}.`}>
      <ResetPasswordForm email={user.email ?? ""} />
    </LoginLayout>
  );
}
