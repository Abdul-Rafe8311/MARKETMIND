import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";

export default function NotFound() {
  return (
    <main>
      <PageHero title="There's nothing here" intro="The link may be wrong, or the report belongs to another account.">
        <Button asChild size="lg" className="mt-8">
          <Link href="/dashboard">Go to your reports</Link>
        </Button>
      </PageHero>
    </main>
  );
}
