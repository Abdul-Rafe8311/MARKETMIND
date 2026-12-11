import { ResearchForm } from "@/components/research-form";
import { monthlyLimit, nextPlan, PLANS, reportsLeft } from "@/lib/plans";
import type { ProfileRow } from "@/lib/supabase/types";
import { formatDate } from "@/lib/utils";
import { UpgradeButton } from "./upgrade-button";

/** The product box, or the way to get more reports once they run out. */
export function StartResearch({ profile, query }: { profile: ProfileRow; query: string }) {
  if (reportsLeft(profile) > 0) return <ResearchForm initialQuery={query} />;
  return <OutOfReports profile={profile} query={query} />;
}

function OutOfReports({ profile, query }: { profile: ProfileRow; query: string }) {
  const { plan } = profile;
  const resetDay = formatDate(profile.quota_resets_at);
  if (plan === "max") {
    return (
      <p className="rounded-2xl bg-shelf p-5">
        You&apos;ve used all {monthlyLimit(profile)} reports this month. You get {PLANS.max.reports} more on {resetDay}.
      </p>
    );
  }
  const next = nextPlan(plan);
  const { name, reports } = PLANS[next];
  return (
    <div className="tone-brand rounded-3xl p-5 sm:p-8">
      <p className="type-h3">
        {query ? `Go ${name} to research ${query}` : `You've used this month's ${monthlyLimit(profile)} ${plan === "free" ? "free " : ""}reports`}
      </p>
      <p className="mt-2 max-w-[60ch]">
        {next === "pro"
          ? `Pro gives you ${reports} full reports a month, with customer complaints, pricing and ad hooks in every one.`
          : `Max gives you ${reports} reports a month, plus profit margins, price watch and PDF export.`}{" "}
        Or wait for {PLANS[plan].reports} more on {resetDay}.
      </p>
      <div className="mt-5 max-w-xs">
        <UpgradeButton to={next} />
      </div>
    </div>
  );
}
