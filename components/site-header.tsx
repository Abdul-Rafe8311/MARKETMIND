import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { Logo } from "./logo";
import { Button } from "./ui/button";

export async function SiteHeader() {
  const user = await getUser();
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="flex items-center">
          <Button asChild variant="ghost">
            <Link href="/pricing">Pricing</Link>
          </Button>
          {user ? <SignedInLinks /> : <SignInLink />}
        </nav>
      </div>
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
