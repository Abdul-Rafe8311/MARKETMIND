import { Check, Minus } from "lucide-react";
import { PLANS } from "@/lib/plans";
import type { Plan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const COLUMNS: Plan[] = ["free", "pro", "max"];

type Row = { label: string } & Record<Plan, string | boolean>;

const ROWS: Row[] = [
  { label: "Reports a month", free: `${PLANS.free.reports}`, pro: `${PLANS.pro.reports}`, max: `${PLANS.max.reports}` },
  { label: "Verdict and score", free: true, pro: true, max: true },
  { label: "Competitors, prices and demand", free: true, pro: true, max: true },
  { label: "Full reports, with complaints and strategy", free: false, pro: true, max: true },
  { label: "Deep web and shopping search", free: false, pro: true, max: true },
  { label: "Amazon and AliExpress data, rival by rival", free: false, pro: true, max: true },
  { label: "Report sent to your email", free: false, pro: true, max: true },
  { label: "Saved reports and competitors", free: false, pro: true, max: true },
  { label: "Deeper search with more sources", free: false, pro: false, max: true },
  { label: "Profit margin analysis", free: false, pro: false, max: true },
  { label: "TikTok trend data", free: false, pro: false, max: true },
  { label: "Daily price watch", free: false, pro: false, max: true },
  { label: "PDF export", free: false, pro: false, max: true },
];

export function PlanComparison() {
  return (
    <Reveal>
      <h2 className="type-h2">Compare plans</h2>
      <table className="mt-8 w-full table-fixed border-collapse">
        <thead>
          <tr className="border-b-2 border-ink">
            <th scope="col" className="w-[46%] py-3 text-left">
              <span className="sr-only">Feature</span>
            </th>
            {COLUMNS.map((plan) => (
              <th key={plan} scope="col" className={cn("type-display py-3 text-xl sm:text-2xl", plan === "pro" && "rounded-t-2xl bg-brand text-on-brand")}>
                {PLANS[plan].name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-b border-line">
              <th scope="row" className="py-3.5 pr-3 text-left leading-tight font-normal">
                {row.label}
              </th>
              {COLUMNS.map((plan) => (
                <td key={plan} className={cn("py-3.5 text-center", plan === "pro" && "bg-shelf")}>
                  <Cell value={row[plan]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Reveal>
  );
}

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return <span className="type-display text-2xl">{value}</span>;
  const Icon = value ? Check : Minus;
  return (
    <>
      <Icon aria-hidden strokeWidth={value ? 3 : 2} className={cn("mx-auto size-5", !value && "text-muted")} />
      <span className="sr-only">{value ? "Included" : "Not included"}</span>
    </>
  );
}
