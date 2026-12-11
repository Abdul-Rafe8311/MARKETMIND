import Link from "next/link";
import { displayName } from "@/lib/display-name";
import { showAdminLink } from "@/lib/profile";
import { SAMPLES } from "@/lib/samples";
import { getUser } from "@/lib/supabase/server";
import { SignOutButton } from "./app/sign-out-button";
import { Logo } from "./logo";
import { SiteMenu } from "./site-menu";
import { Button } from "./ui/button";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: `/sample/${SAMPLES[0].slug}`, label: "Samples" },
];

/** The floating pill at the top of every page. */
export async function SiteHeader() {
  const user = await getUser();
  const admin = user ? await showAdminLink(user.id) : false;
  return (
    <header className="sticky top-3 z-30 mx-auto mt-3 h-15 w-full max-w-[1272px] px-3">
      <div className="tone-light grid h-full grid-cols-[1fr_auto] items-center gap-2 rounded-full border border-line px-1.5 shadow-lift sm:px-3 md:grid-cols-[1fr_auto_1fr]">
        <div>
          <Logo />
        </div>
        <nav aria-label="Main" className="hidden md:flex">
          {LINKS.map(({ href, label }) => (
            <Button key={href} asChild variant="ghost" className="px-4">
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          {user ? <SignedIn initial={(displayName(user) || user.email || "?").charAt(0)} admin={admin} /> : <SignedOut />}
          <SiteMenu links={menuLinks(Boolean(user), admin)} signOut={Boolean(user)} />
        </div>
      </div>
    </header>
  );
}

function menuLinks(signedIn: boolean, admin: boolean) {
  if (!signedIn) return [...LINKS, { href: "/login", label: "Log in" }];
  return admin ? [...LINKS, { href: "/admin", label: "Admin" }] : LINKS;
}

function SignedOut() {
  return (
    <>
      <Button asChild variant="ghost" className="hidden px-4 md:inline-flex">
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild>
        <Link href="/dashboard">Start free</Link>
      </Button>
    </>
  );
}

function SignedIn({ initial, admin }: { initial: string; admin: boolean }) {
  return (
    <>
      <Button asChild className="px-3.5 text-sm sm:px-5 sm:text-base">
        <Link href="/dashboard">Dashboard</Link>
      </Button>
      {admin && (
        <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
          <Link href="/admin">Admin</Link>
        </Button>
      )}
      <SignOutButton compact className="hidden md:block" />
      <Link
        href="/profile"
        aria-label="Your profile"
        className="type-display grid size-11 shrink-0 place-items-center rounded-full border border-line bg-shelf text-xl text-brand transition-colors hover:border-brand"
      >
        {initial}
      </Link>
    </>
  );
}
