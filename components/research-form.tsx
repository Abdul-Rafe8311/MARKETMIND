"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { usePost } from "@/lib/use-post";
import { EXAMPLE_PRODUCTS, ResearchField } from "./research-field";

export function ResearchForm({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const { post, busy, error } = usePost<{ reportId: string }>("/api/research");

  async function start(event: FormEvent) {
    event.preventDefault();
    const result = await post({ query });
    if (result.ok) return router.push(`/researching?task=${result.data.reportId}`);
    if (result.status === 402) router.refresh();
  }

  return (
    <form onSubmit={start}>
      <ResearchField
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        busy={busy}
        disabled={query.trim().length < 2}
        autoFocus
      />
      {error && (
        <p role="alert" className="mt-2 font-semibold text-nogo">
          {error}
        </p>
      )}
      <p className="mt-2 flex flex-wrap items-center gap-x-3">
        <span>Try</span>
        {EXAMPLE_PRODUCTS.map((product) => (
          <button
            key={product}
            type="button"
            className="min-h-11 underline underline-offset-4"
            onClick={() => setQuery(product)}
          >
            {product}
          </button>
        ))}
      </p>
    </form>
  );
}
