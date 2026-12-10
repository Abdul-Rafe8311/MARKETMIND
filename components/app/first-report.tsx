import Link from "next/link";
import { SampleCard } from "@/components/report-card";
import { EXAMPLE_PRODUCTS } from "@/components/research-field";
import { SAMPLES } from "@/lib/samples";

/** For someone with no reports yet. */
export function FirstReport() {
  return (
    <section>
      <h2 className="label-type text-3xl">Research your first product</h2>
      <p className="mt-2 max-w-[55ch] text-muted">Pick one to start with, or type your own. You&apos;ll have a verdict in about a minute.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {EXAMPLE_PRODUCTS.map((product) => (
          <li key={product}>
            <Link
              href={`/new?q=${encodeURIComponent(product)}`}
              className="tag-shape inline-flex min-h-11 items-center bg-ticket pr-6 pl-4 font-semibold text-on-ticket transition-transform duration-200 hover:-translate-y-0.5"
            >
              {product}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8">Or see what you&apos;ll get:</p>
      <ul className="mt-3 grid gap-4 sm:grid-cols-3">
        {SAMPLES.map(({ slug, name, report }) => (
          <li key={slug}>
            <SampleCard slug={slug} name={name} verdict={report.verdict} score={report.score} />
          </li>
        ))}
      </ul>
    </section>
  );
}
