import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { ReportPdf } from "@/components/pdf/report-pdf";
import { loadFullReport } from "@/lib/full-report";
import { includesPlan } from "@/lib/plans";
import { requireProfile } from "@/lib/profile";
import { productTitle } from "@/lib/report-title";
import { getUser } from "@/lib/supabase/server";

type PdfRouteProps = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: PdfRouteProps) {
  if (!(await getUser())) return NextResponse.json({ error: "Sign in to download this report." }, { status: 401 });
  if (!includesPlan((await requireProfile()).plan, "max")) {
    return NextResponse.json({ error: "PDF export is part of Max." }, { status: 403 });
  }

  const report = await loadFullReport((await params).id);
  if (!report) return NextResponse.json({ error: "That report doesn't exist." }, { status: 404 });

  const { product } = report.result;
  const pdf = await renderToBuffer(<ReportPdf title={productTitle(product)} report={report} />);
  const name =
    product
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "report";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="marketmind-${name}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
