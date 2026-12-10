import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <h1 className="label-type text-4xl">There&apos;s nothing here</h1>
      <p className="mt-3 mb-6">The link may be wrong, or the report belongs to another account.</p>
      <Button asChild>
        <Link href="/dashboard">Go to your reports</Link>
      </Button>
    </PageShell>
  );
}
