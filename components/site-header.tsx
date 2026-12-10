import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { FloatingBar } from "./landing/floating-bar";
import { Logo } from "./logo";
import { Button } from "./ui/button";

/** Floating on marketing pages. Plain elsewhere, where reports have their own sticky bar. */
export async function SiteHeader({ floating = false }: { floating?: boolean }) {
  const user = await getUser();
  const content = (
    <>
      <Logo />
      <nav aria-label="Main" className="flex items-center">
        {floating && (
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/#how-it-works">How it works</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href="/pricing">Pricing</Link>
        </Button>
        {user ? <SignedInLinks /> : <SignInLink />}
      </nav>
    </>
  );
  if (floating) return <FloatingBar>{content}</FloatingBar>;
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-2 px-4 py-2 sm:px-6">{content}</div>
    </header>
  );
}

function SignInLink() {
  return (
    <Button asChild variant="ghost">
      <Link href="/login">Sign in</Link>
    </Button>
  );
}

function SignedInLinks() {
  return (
    <>
      <Button asChild variant="ghost">
        <Link href="/dashboard">Reports</Link>
      </Button>
      <form action="/auth/signout" method="post" className="hidden sm:block">
        <Button variant="ghost">Sign out</Button>
      </form>
    </>
  );
}
