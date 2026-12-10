import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeroIntro } from "@/components/landing/hero";
import { ProCard } from "@/components/landing/plan-cards";
import { LoginDivider, LoginLayout } from "@/components/login/login-layout";
import { VerdictTicket } from "@/components/report/verdict-ticket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SAMPLES } from "@/lib/samples";
import type { Theme } from "@/lib/theme";

// Temporary. Delete this folder once a theme is picked.
export const metadata: Metadata = { title: "Design preview", robots: { index: false } };

type Option = { letter: string; name: string; theme: Theme };

const OPTIONS: Option[] = [
  { letter: "a", name: "Dark premium", theme: "dark" },
  { letter: "b", name: "Light clean", theme: "light" },
  { letter: "c", name: "Yellow and navy, refined", theme: "refined" },
];

const [GO_SAMPLE, RISKY_SAMPLE] = SAMPLES;

type PreviewProps = { searchParams: Promise<{ only?: string }> };

export default async function DesignPreviewPage({ searchParams }: PreviewProps) {
  const { only } = await searchParams;
  const picked = OPTIONS.filter(({ letter }) => letter === only);
  const shown = picked.length > 0 ? picked : OPTIONS;

  return (
    <div className="p-3 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="label-type text-4xl">Pick a theme</h1>
        <nav aria-label="Themes" className="flex flex-wrap gap-2">
          <PreviewLink href="/design-preview" active={picked.length === 0}>
            Side by side
          </PreviewLink>
          {OPTIONS.map(({ letter }) => (
            <PreviewLink key={letter} href={`/design-preview?only=${letter}`} active={letter === only}>
              {letter.toUpperCase()} full size
            </PreviewLink>
          ))}
        </nav>
      </header>
      <div className="relative mt-4 flex snap-x gap-4 overflow-x-auto pb-4">
        {shown.map((option) => (
          <ThemeColumn key={option.letter} option={option} />
        ))}
      </div>
    </div>
  );
}

function PreviewLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Button asChild variant={active ? "default" : "outline"}>
      <Link href={href} aria-current={active ? "page" : undefined}>
        {children}
      </Link>
    </Button>
  );
}

function ThemeColumn({ option: { letter, name, theme } }: { option: Option }) {
  return (
    <section
      aria-label={`Theme ${letter.toUpperCase()}`}
      data-theme={theme}
      className="min-w-[min(22rem,88vw)] flex-1 snap-start overflow-hidden rounded-2xl border border-line bg-paper text-ink"
    >
      <h2 className="label-type bg-panel p-4 text-2xl text-on-panel">
        <span className="text-ticket">{letter.toUpperCase()}.</span> {name}
      </h2>
      <div className="bg-linear-to-b from-hero from-35% via-hero/60 via-75% to-paper px-5 py-12">
        <div className="mx-auto max-w-[1032px]">
          <HeroIntro sampleSlug={GO_SAMPLE.slug} />
        </div>
      </div>
      <div className="mx-auto max-w-[1072px] space-y-10 p-5">
        <VerdictCards />
        <Buttons />
        <PricingCard />
      </div>
      <div className="border-t border-line">
        <LoginPreview />
      </div>
    </section>
  );
}

function VerdictCards() {
  return (
    <div className="space-y-4">
      <h3 className="label-type text-2xl">Verdict cards</h3>
      <VerdictTicket verdict="GO" score={GO_SAMPLE.report.score} reason={GO_SAMPLE.report.result.reason} />
      <VerdictTicket verdict="RISKY" score={RISKY_SAMPLE.report.score} reason={RISKY_SAMPLE.report.result.reason} />
      <VerdictTicket verdict="NO-GO" score={28} reason="Example only. This is how a product to skip looks." />
    </div>
  );
}

function Buttons() {
  return (
    <div>
      <h3 className="label-type text-2xl">Buttons</h3>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button>Research it</Button>
        <Button variant="ticket">Go Pro</Button>
        <Button variant="outline">Try a sample</Button>
        <Button variant="ghost">Pricing</Button>
        <Button disabled>Starting</Button>
      </div>
    </div>
  );
}

function PricingCard() {
  return (
    <div className="max-w-md pb-8">
      <h3 className="label-type mb-4 text-2xl">Pricing card</h3>
      <ProCard>
        <Button className="w-full">Go Pro</Button>
      </ProCard>
    </div>
  );
}

function LoginPreview() {
  return (
    <LoginLayout subtitle="Sign in or sign up. 3 free reports a month." className="min-h-0 @4xl:min-h-[46rem]">
      <div className="mt-8 space-y-6">
        <Button className="min-h-13 w-full text-lg">Continue with Google</Button>
        <LoginDivider />
        <div className="space-y-3">
          <Input aria-label="Email" type="email" placeholder="you@yourstore.com" />
          <Button variant="outline" className="w-full">
            Email me a link
          </Button>
        </div>
      </div>
    </LoginLayout>
  );
}
