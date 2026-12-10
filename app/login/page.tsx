import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { productFromPath, safeNextPath } from "@/lib/paths";
import { isGoogleEnabled } from "@/lib/supabase/google";
import { getUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Sign in" };

type LoginPageProps = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);
  if (await getUser()) redirect(nextPath);
  const product = productFromPath(nextPath);

  return (
    <main className="mx-auto max-w-md px-4 pt-6 pb-20">
      <Logo />
      <h1 className="label-type mt-12 text-4xl text-balance">
        {product ? `Sign in to research ${product}` : "Sign in to MarketMind"}
      </h1>
      <p className="mt-3 text-muted">{PLANS.free.reports} free reports a month. No card needed.</p>
      {error && (
        <p role="alert" className="mt-6 border-l-4 border-nogo bg-shelf p-3">
          That sign-in didn&apos;t work. Send a new link, and open it in this browser.
        </p>
      )}
      <LoginForm nextPath={nextPath} withGoogle={await isGoogleEnabled()} />
    </main>
  );
}
