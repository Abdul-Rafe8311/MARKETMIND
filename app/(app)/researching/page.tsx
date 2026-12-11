import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { StartResearch } from "@/components/app/start-research";
import { PageShell } from "@/components/page-shell";
import { FailedTask } from "@/components/researching/failed-task";
import { ResearchTask } from "@/components/researching/research-task";
import { Button } from "@/components/ui/button";
import { requireProfile, requireUserId } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";
import { loadTasks, loadUsualSeconds } from "@/lib/tasks";

export const metadata: Metadata = { title: "Researching" };

// Never cached: every visitor sees only their own research.
export const dynamic = "force-dynamic";

type ResearchingProps = { searchParams: Promise<{ task?: string }> };

export default async function ResearchingPage({ searchParams }: ResearchingProps) {
  const userId = await requireUserId();
  const [{ task: wanted }, profile, { active, failed }, usualSeconds] = await Promise.all([
    searchParams,
    requireProfile(),
    loadTasks(userId),
    loadUsualSeconds(userId),
  ]);
  const isActive = active.some(({ id }) => id === wanted);
  if (wanted && !isActive && (await isFinished(wanted, userId))) redirect(`/report/${wanted}`);

  const openId = isActive ? wanted : active[0]?.id;
  const tasks = active.toSorted((a, b) => Number(b.id === openId) - Number(a.id === openId));
  return (
    <PageShell className="max-w-[1560px]">
      <div className="tone-deep agent-grid rounded-3xl p-4 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h1 className="type-h1">Researching</h1>
          {active.length > 0 && (
            <Button asChild variant="outline">
              <Link href="/new">New research</Link>
            </Button>
          )}
        </div>
        {active.length === 0 && (
          <section className="rounded-3xl border border-line bg-card p-5 sm:p-8">
            <h2 className="type-h3">Your agents are free</h2>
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
            <h2 className="type-h3">Didn&apos;t finish in the last day</h2>
            {failed.map(({ id, title, query }) => (
              <FailedTask key={id} title={title} query={query} />
            ))}
          </section>
        )}
      </div>
    </PageShell>
  );
}

async function isFinished(id: string, userId: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("reports").select("status").eq("id", id).eq("user_id", userId).maybeSingle();
  return data?.status === "done";
}
