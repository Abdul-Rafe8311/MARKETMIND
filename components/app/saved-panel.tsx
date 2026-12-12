import { ArrowRight, Lock } from "lucide-react";
import Link from "next/link";
import { Thumbnail } from "@/components/report/thumbnail";
import { includesPlan } from "@/lib/plans";
import { getRates } from "@/lib/rates";
import { reportMoney } from "@/lib/report-money";
import { loadSavedSafely } from "@/lib/saved";
import type { ProfileRow } from "@/lib/supabase/types";
import { Card } from "@/components/ui/card";

const SHOWN = 3;

/** The latest saved products, on the dashboard. */
export async function SavedPanel({ profile: { id, plan } }: { profile: ProfileRow }) {
  const isPaid = includesPlan(plan, "pro");
  const [saved, rates] = await Promise.all([isPaid ? loadSavedSafely(id) : [], getRates()]);
  return (
    <Card title="Saved products">
      {saved.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {saved.slice(0, SHOWN).map(({ competitor, country, currency }) => (
            <li key={competitor.link} className="flex items-center gap-3">
              <Thumbnail src={competitor.image} />
              <span className="min-w-0 text-sm">
                <span className="line-clamp-2 font-semibold break-words">{competitor.name}</span>
                <span className="text-muted">
                  {reportMoney({ country, currency }, rates).format(competitor.price)}, {competitor.store}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">
          {isPaid ? "Press Save beside any competitor in a report." : "Keep an eye on rival products. Part of Pro."}
        </p>
      )}
      <Link href="/saved" className="group mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
        {!isPaid && <Lock aria-hidden className="size-4" />}
        {saved.length > 0 ? `See all ${saved.length}` : "Saved products"}
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
      </Link>
    </Card>
  );
}
