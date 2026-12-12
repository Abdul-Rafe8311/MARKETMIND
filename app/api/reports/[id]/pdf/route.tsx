import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { ReportPdf } from "@/components/pdf/report-pdf";
import { requirePlan } from "@/lib/api";
import { loadFullReport } from "@/lib/full-report";
import { getRates } from "@/lib/rates";
import { inDisplayCurrency } from "@/lib/report-money";
import { productTitle } from "@/lib/report-title";
import type { FullReport } from "@/lib/schemas/report";

// Drawing a long report takes a few seconds, and needs Node: the PDF library doesn't run on the edge.
export const runtime = "nodejs";
export const maxDuration = 60;

type PdfRouteProps = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: PdfRouteProps) {
  const access = await requirePlan("max", { signedOut: "Sign in to download this report.", upgrade: "PDF export is part of Max." });
  if ("refusal" in access) return access.refusal;

  const report = await loadFullReport((await params).id);
  if (!report) return NextResponse.json({ error: "That report doesn't exist." }, { status: 404 });

  const { product } = report.result;
  const { report: shown, note } = inDisplayCurrency(report, await getRates());
  const pdf = await draw(product, shown, note);
  // Always an answer the button can show. A thrown error would come back as an empty page.
  if (!pdf) return NextResponse.json({ error: "The PDF couldn't be made. Try again in a moment." }, { status: 500 });
  const name =
    product
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "report";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-length": String(pdf.length),
      "content-disposition": `attachment; filename="marketmind-${name}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}

async function draw(product: string, report: FullReport, currencyNote: string | null): Promise<Buffer | null> {
  try {
    return await renderToBuffer(<ReportPdf title={productTitle(product)} report={report} currencyNote={currencyNote} />);
  } catch (error) {
    console.error("Drawing the PDF failed:", error);
    return null;
  }
}
