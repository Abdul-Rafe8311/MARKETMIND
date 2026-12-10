import { NextResponse } from "next/server";
import { toCsv } from "@/lib/csv";
import { loadFinishedReports } from "@/lib/finished-reports";
import { getUser } from "@/lib/supabase/server";

const MAX_ROWS = 1000;
const HEADINGS = ["Product", "Date", "Verdict", "Score", "Listings", "Lowest price", "Typical price", "Highest price", "Reviews"];

/** A user's own reports as a spreadsheet. Only what every plan can see. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const reports = await loadFinishedReports(user.id, MAX_ROWS);
  const rows = reports.map(({ title, createdAt, verdict, score, result: { market } }) => [
    title,
    createdAt.slice(0, 10),
    verdict,
    score,
    market.competitorCount,
    market.minPrice,
    market.medianPrice,
    market.maxPrice,
    market.reviewVolume,
  ]);
  return new NextResponse(toCsv([HEADINGS, ...rows]), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="marketmind-reports.csv"',
      "cache-control": "no-store",
    },
  });
}
