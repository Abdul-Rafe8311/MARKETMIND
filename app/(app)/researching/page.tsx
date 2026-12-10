import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { StartResearch } from "@/components/app/start-research";
import { PageShell } from "@/components/page-shell";
import { FailedTask } from "@/components/researching/failed-task";
import { ResearchTask } from "@/components/researching/research-task";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";
import { loadTasks, loadUsualSeconds } from "@/lib/tasks";

export const metadata: Metadata = { title: "Researching" };

// Never cached: every visitor sees only their own research.
export const dynamic = "force-dynamic";

type ResearchingProps = { searchParams: Promise<{ task?: string }> };

export default async function ResearchingPage({ searchParams }: ResearchingProps) {
  const [{ task: wanted }, profile] = await Promise.all([searchParams, requireProfile()]);
  const [{ active, failed }, usualSeconds] = await Promise.all([loadTasks(profile.id), loadUsualSeconds(profile.id)]);
  const isActive = active.some(({ id }) => id === wanted);
  if (wanted && !isActive && (await isFinished(wanted, profile.id))) redirect(`/report/${wanted}`);

  const openId = isActive ? wanted : active[0]?.id;
  const tasks = active.toSorted((a, b) => Number(b.id === openId) - Number(a.id === openId));
  return (
    <div className="night agent-grid min-h-dvh bg-paper">
      <PageShell className="max-w-[1560px]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="label-type text-4xl sm:text-5xl">Researching</h1>
          {active.length > 0 && (
            <Button asChild variant="outline">
              <Link href="/new">New research</Link>
            </Button>
          )}
        </div>
        {active.length === 0 && (
          <section className="rounded-2xl border border-edge bg-linear-to-br from-hero to-panel p-5 sm:p-8">
            <h2 className="label-type text-3xl text-balance sm:text-4xl">Your agents are free</h2>
            <p className="mt-2 mb-5 max-w-[60ch] text-muted">Give them a product and watch them work out whether to sell it.</p>
            <StartResearch profile={profile} query="" />
          </section>
        )}
        <div className="space-y-5">
          {tasks.map((task) => (
            <ResearchTask key={task.id} task={task} usualSeconds={usualSeconds} open={task.id === openId} />
          ))}
        </div>
        {failed.length > 0 && (
          <section className="mt-10 space-y-3">
            <h2 className="font-bold">Didn&apos;t finish in the last day</h2>
            {failed.map(({ id, title, query }) => (
              <FailedTask key={id} title={title} query={query} />
            ))}
          </section>
        )}
      </PageShell>
    </div>
  );
}

async function isFinished(id: string, userId: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("reports").select("status").eq("id", id).eq("user_id", userId).maybeSingle();
  return data?.status === "done";
}
