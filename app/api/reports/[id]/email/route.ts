import { NextResponse } from "next/server";
import { z } from "zod";
import { sendReportEmail, DAILY_EMAIL_LIMIT, type SendOutcome } from "@/lib/email/report-email";
import { requestOrigin } from "@/lib/request-origin";
import { getUser } from "@/lib/supabase/server";

type EmailRouteProps = { params: Promise<{ id: string }> };

const FAILURES: Record<Exclude<SendOutcome, "sent">, { error: string; status: number }> = {
  skipped: { error: "Email isn't set up on this site yet.", status: 503 },
  limit: { error: `You've reached today's limit of ${DAILY_EMAIL_LIMIT} emails. Try again tomorrow.`, status: 429 },
  upgrade: { error: "Email report is part of Pro.", status: 403 },
  not_found: { error: "That report doesn't exist or isn't finished.", status: 404 },
  duplicate: { error: "That report was already emailed.", status: 409 },
  failed: { error: "The email couldn't be sent. Try again.", status: 502 },
};

/** Emails a report to the signed-in person. There is no way to name another recipient: the body is never read. */
export async function POST(request: Request, { params }: EmailRouteProps) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in to email a report." }, { status: 401 });

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json(FAILURES.not_found, { status: 404 });

  const outcome = await sendReportEmail({ userId: user.id, reportId: id, type: "manual", origin: requestOrigin(request) });
  if (outcome === "sent") return NextResponse.json({ sent: true });
  const { error, status } = FAILURES[outcome];
  return NextResponse.json({ error }, { status });
}
