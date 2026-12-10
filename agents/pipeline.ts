import "server-only";
import type { ReviewsOutput } from "@/lib/schemas/agents";
import type { Insights, MarketFindings, ReportResult, Scan } from "@/lib/schemas/report";
import type { OnCost, RunCost } from "@/lib/apify";
import { includesPlan } from "@/lib/plans";
import { saveReportCost } from "@/lib/report-cost";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { AgentName, Json, Plan, StepRow } from "@/lib/supabase/types";
import { formatPrice, pluralise } from "@/lib/utils";
import { runCompetitors } from "./competitors";
import { runReviews } from "./reviews";
import { runSearch } from "./search";
import { runStrategist } from "./strategist";

type Job = { reportId: string; query: string; plan: Plan };
type Finding = { summary: string; output?: Json };

/** Runs all four agents and saves the report. Never throws. */
export async function runPipeline(job: Job): Promise<void> {
  const { reportId } = job;
  const costs: RunCost[] = [];
  try {
    await research(job, (cost) => costs.push(cost));
  } catch (error) {
    console.error(`Report ${reportId} failed:`, error);
    const { error: saveError } = await createAdminSupabase().rpc("fail_report", { p_report_id: reportId });
    if (saveError) console.error(`Report ${reportId} could not be marked failed:`, saveError.message);
  } finally {
    await saveReportCost(reportId, costs);
  }
}

async function research({ reportId, query, plan }: Job, onCost: OnCost): Promise<void> {
  const progress = trackScans(reportId);
  const search = await runStep(
    reportId,
    "search",
    async () => {
      const found = await runSearch(query, {
        withSuppliers: includesPlan(plan, "max"),
        onScan: progress.onScan,
        onCost,
      });
      await progress.saved();
      return found;
    },
    (found) => ({
      summary: `Found ${pluralise(found.listings.length, "listing")} for ${found.product}`,
      output: { scans: found.scans },
    }),
  );

  const rivals = await runStep(reportId, "competitors", () => runCompetitors(search), (found) => ({
    summary: `${pluralise(found.market.competitorCount, "competitor")}, from ${formatPrice(found.market.minPrice)} to ${formatPrice(found.market.maxPrice)}`,
    output: {
      product: search.product,
      market: found.market,
      competitors: found.competitors,
    } satisfies MarketFindings,
  }));

  // Counts only: step rows are visible to free users.
  const voice = await runStep(reportId, "reviews", () => runReviews(search.product), (found) => ({
    summary: `Found ${pluralise(found.complaints.length, "complaint")} and ${pluralise(found.praises.length, "praise")}`,
  })).catch((): ReviewsOutput => ({
    complaints: [],
    praises: [],
    notes: ["Customer reviews couldn't be read for this report."],
  }));

  const decision = await runStep(
    reportId,
    "strategist",
    () => runStrategist({ search, rivals, voice }),
    (found) => ({ summary: `Verdict: ${found.verdict}` }),
  );

  const result: ReportResult = {
    product: search.product,
    market: rivals.market,
    competitors: rivals.competitors,
    reason: decision.reason,
    complaintCount: voice.complaints.length,
    praiseCount: voice.praises.length,
    scans: search.scans,
    trend: search.trend,
    notes: [...search.notes, ...voice.notes],
  };
  const insights: Insights = {
    complaints: voice.complaints,
    praises: voice.praises,
    strategy: decision.strategy,
  };

  const { error } = await createAdminSupabase().rpc("complete_report", {
    p_report_id: reportId,
    p_verdict: decision.verdict,
    p_score: decision.score,
    p_result: result,
    p_insights: insights,
    p_margin: decision.margin,
  });
  if (error) throw new Error(`Saving the report failed: ${error.message}`);
}

/** Runs one agent, recording its progress for the live timeline. */
async function runStep<T>(
  reportId: string,
  agent: AgentName,
  run: () => Promise<T>,
  describe: (output: T) => Finding,
): Promise<T> {
  await saveStep(reportId, agent, { status: "running" });
  try {
    const output = await run();
    const { summary, output: publicOutput = null } = describe(output);
    await saveStep(reportId, agent, { status: "done", summary, output: publicOutput });
    return output;
  } catch (error) {
    await saveStep(reportId, agent, { status: "failed" });
    throw error;
  }
}

/** Saves checklist updates one at a time, so an older one can't overwrite a newer one. */
function trackScans(reportId: string) {
  let queue: Promise<void> = Promise.resolve();
  return {
    onScan: (scans: Scan[]) => {
      queue = queue.then(() => saveStep(reportId, "search", { output: { scans } })).catch(console.error);
    },
    saved: () => queue,
  };
}

async function saveStep(reportId: string, agent: AgentName, changes: Partial<StepRow>): Promise<void> {
  const { error } = await createAdminSupabase()
    .from("report_steps")
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("report_id", reportId)
    .eq("agent", agent);
  if (error) console.error(`Saving ${agent} progress failed:`, error.message);
}
