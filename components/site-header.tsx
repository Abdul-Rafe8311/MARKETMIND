import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { FloatingBar } from "./landing/floating-bar";
import { Logo } from "./logo";
import { Button } from "./ui/button";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#sample-report", label: "Samples" },
];

/** Floating on marketing pages. Plain elsewhere, where reports have their own sticky bar. */
export async function SiteHeader({ floating = false }: { floating?: boolean }) {
  const user = await getUser();
  if (floating) {
    return (
      <FloatingBar>
        <div>
          <Logo />
        </div>
        <nav aria-label="Main" className="hidden md:flex">
          {LINKS.map(({ href, label }) => (
            <Button key={href} asChild variant="ghost">
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-2">
          <PricingLink className="md:hidden" />
          {user ? <SignedInPills /> : <SignedOutPills />}
        </div>
      </FloatingBar>
    );
  }
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="flex items-center">
          <PricingLink />
          {user ? <SignedInLinks /> : <SignInLink />}
        </nav>
      </div>
    </header>
  );
}

function PricingLink({ className }: { className?: string }) {
  return (
    <Button asChild variant="ghost" className={className}>
      <Link href="/pricing">Pricing</Link>
    </Button>
  );
}

const WHITE_PILL = "rounded-full bg-ink text-paper hover:bg-ink/85";
const ACCENT_PILL = "hidden rounded-full bg-ticket text-on-ticket hover:bg-ticket/85 sm:inline-flex";

function SignedOutPills() {
  return (
    <>
      <Button asChild className={WHITE_PILL}>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild className={ACCENT_PILL}>
        <Link href="/dashboard">Start free</Link>
      </Button>
    </>
  );
}

function SignedInPills() {
  return (
    <>
      <form action="/auth/signout" method="post" className="hidden sm:block">
        <Button variant="ghost">Sign out</Button>
      </form>
      <Button asChild className={WHITE_PILL}>
        <Link href="/dashboard">Reports</Link>
      </Button>
    </>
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
