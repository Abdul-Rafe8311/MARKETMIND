import "server-only";
import type { ReviewsOutput } from "@/lib/schemas/agents";
import type { Insights, MarketFindings, ReportResult } from "@/lib/schemas/report";
import type { OnCost, RunCost } from "@/lib/apify";
import { searchMarketOf, type CountryCode } from "@/lib/countries";
import { emailFinishedReport } from "@/lib/email/report-email";
import { isMockMode } from "@/lib/fixtures";
import { DATA_LIMITS } from "@/lib/plans";
import { saveReportCost } from "@/lib/report-cost";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { AgentName, Json, Plan, StepRow } from "@/lib/supabase/types";
import { formatPrice, pluralise } from "@/lib/utils";
import { runCompetitors } from "./competitors";
import { NoCompetitorsError } from "./errors";
import { runReviews } from "./reviews";
import { runSearch } from "./search";
import { runStrategist } from "./strategist";

type Job = { reportId: string; userId: string; query: string; plan: Plan; country: CountryCode };
type Finding = { summary: string; output?: Note };
/** A piece of progress worth showing. Later ones add to earlier ones. */
type Note = { [key: string]: Json };

/** Runs all four agents and saves the report. Never throws. */
export async function runPipeline(job: Job): Promise<void> {
  const { reportId } = job;
  const costs: RunCost[] = [];
  try {
    await research(job, (cost) => costs.push(cost));
    // The report is saved by now: a problem with email must never undo it.
    await emailFinishedReport(job.userId, reportId).catch((error) => console.error(`Emailing report ${reportId} failed:`, error));
  } catch (error) {
    console.error(`Report ${reportId} failed:`, error);
    const saveError = await markFailed(reportId, error instanceof NoCompetitorsError);
    if (saveError) console.error(`Report ${reportId} could not be marked failed:`, saveError.message);
  } finally {
    await saveReportCost(reportId, costs);
  }
}

/** PostgREST's code for a function the database doesn't have yet, so the site keeps working until migration 0009 is run. */
const MISSING_FUNCTION = "PGRST202";

/**
 * Fails the report and returns its credit. A search that found nothing was still paid for, so it only earns
 * a few refunds a day. Returns the database's error, if any.
 */
async function markFailed(reportId: string, foundNothing: boolean): Promise<{ message: string } | null> {
  const admin = createAdminSupabase();
  const { error } = await admin.rpc("fail_report", { p_report_id: reportId, p_capped: foundNothing });
  if (error?.code !== MISSING_FUNCTION) return error;
  return (await admin.rpc("fail_report", { p_report_id: reportId })).error;
}

async function research({ reportId, query, plan, country }: Job, onCost: OnCost): Promise<void> {
  // Saved results are all in dollars, whatever the country, so in mock mode the report is too.
  const searched = searchMarketOf(isMockMode ? "WW" : country);
  const money = (value: number) => formatPrice(value, searched.currency);
  const search = await runStep(
    reportId,
    "search",
    (note) =>
      runSearch(query, {
        limits: DATA_LIMITS[plan],
        country: searched,
        onProduct: (product) => note({ product }),
        onScan: (scans) => note({ scans }),
        onCost,
      }),
    (found) => ({
      summary: `Found ${pluralise(found.listings.length, "listing")} for ${found.product}`,
      output: { scans: found.scans, image: found.listings.find(({ image }) => image)?.image ?? null },
    }),
  );

  const rivals = await runStep(
    reportId,
    "competitors",
    (note) => runCompetitors(search, (candidates) => note({ candidates })),
    (found) => ({
      summary: `${pluralise(found.market.competitorCount, "competitor")}, from ${money(found.market.minPrice)} to ${money(found.market.maxPrice)}`,
      output: {
        product: search.product,
        market: found.market,
        competitors: found.competitors,
        currency: searched.currency,
      } satisfies MarketFindings,
    }),
  );

  // Counts only: step rows are visible to free users.
  const voice = await runStep(
    reportId,
    "reviews",
    (note) => runReviews(search.product, DATA_LIMITS[plan].tavilySearches, (pages) => note({ pages })),
    (found) => ({
      summary: `Found ${pluralise(found.complaints.length, "complaint")} and ${pluralise(found.praises.length, "praise")}`,
      output: { complaints: found.complaints.length, praises: found.praises.length },
    }),
  ).catch((): ReviewsOutput => ({
    complaints: [],
    praises: [],
    notes: ["Customer reviews couldn't be read for this report."],
  }));

  const decision = await runStep(
    reportId,
    "strategist",
    () => runStrategist({ search, rivals, voice, currency: searched.currency }),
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
    country,
    currency: searched.currency,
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

/** Runs one agent, recording its progress for the live screen. */
async function runStep<T>(
  reportId: string,
  agent: AgentName,
  run: (note: (part: Note) => void) => Promise<T>,
  describe: (output: T) => Finding,
): Promise<T> {
  let noted: Note = {};
  // One save at a time, so an older one can't overwrite a newer one.
  let saving = saveStep(reportId, agent, { status: "running" });
  const note = (part: Note) => {
    const output = (noted = { ...noted, ...part });
    saving = saving.then(() => saveStep(reportId, agent, { output }));
  };

  try {
    const result = await run(note);
    const { summary, output = {} } = describe(result);
    await saving;
    await saveStep(reportId, agent, { status: "done", summary, output: { ...noted, ...output } });
    return result;
  } catch (error) {
    await saving;
    await saveStep(reportId, agent, { status: "failed" });
    throw error;
  }
}

async function saveStep(reportId: string, agent: AgentName, changes: Partial<StepRow>): Promise<void> {
  const { error } = await createAdminSupabase()
    .from("report_steps")
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("report_id", reportId)
    .eq("agent", agent);
  if (error) console.error(`Saving ${agent} progress failed:`, error.message);
}
