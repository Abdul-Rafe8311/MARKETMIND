"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CountryPicker } from "@/components/research/country-picker";
import { parseCountry, WORLDWIDE, type CountryCode } from "@/lib/countries";
import { usePost } from "@/lib/use-post";
import { EXAMPLE_PRODUCTS, ResearchField } from "./research-field";

const COUNTRY_KEY = "marketmind:country";

/** The last country chosen on this device. Storage can be blocked, so a failure just means worldwide. */
function rememberedCountry(): CountryCode {
  try {
    return parseCountry(localStorage.getItem(COUNTRY_KEY));
  } catch {
    return WORLDWIDE;
  }
}

export function ResearchForm({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [country, setCountry] = useState<CountryCode>(WORLDWIDE);
  // Read after the first paint, so the server's markup and the browser's agree.
  useEffect(() => setCountry(rememberedCountry()), []);

  function chooseCountry(chosen: CountryCode) {
    setCountry(chosen);
    try {
      localStorage.setItem(COUNTRY_KEY, chosen);
    } catch {
      // Not being able to remember it is fine.
    }
  }

  const { post, busy, error } = usePost<{ reportId: string }>("/api/research");

  async function start(event: FormEvent) {
    event.preventDefault();
    const result = await post({ query, country });
    if (result.ok) return router.push(`/researching?task=${result.data.reportId}`);
    if (result.status === 402) router.refresh();
  }

  return (
    <form onSubmit={start}>
      <ResearchField
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        busy={busy}
        leading={<CountryPicker value={country} onChange={chooseCountry} />}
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
