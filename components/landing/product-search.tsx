import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** The main way in. Signed-out visitors sign in first, and keep what they typed. */
export function ProductSearch({ className }: { className?: string }) {
  return (
    <form action="/dashboard" className={cn("group relative", className)}>
      <div aria-hidden className="absolute -inset-3 rounded-[2rem] bg-ticket/45 blur-2xl transition-opacity duration-300 group-focus-within:opacity-100 sm:opacity-70" />
      <div className="relative flex flex-col gap-2 rounded-2xl bg-ink p-2 text-paper ring-ticket transition-shadow duration-200 group-focus-within:ring-4 sm:flex-row sm:items-center">
        <label htmlFor="q" className="sr-only">
          Product name or link
        </label>
        <div className="flex min-w-0 flex-1 items-center gap-3 pl-3 sm:pl-4">
          <Search aria-hidden className="size-6 shrink-0 text-ticket" strokeWidth={2.5} />
          <input
            id="q"
            name="q"
            required
            minLength={2}
            maxLength={500}
            placeholder="Product name or link"
            className="h-13 w-full min-w-0 bg-transparent text-lg font-medium outline-none placeholder:text-paper/60 sm:h-15 sm:text-xl"
          />
        </div>
        <button className="min-h-13 rounded-xl bg-ticket px-7 text-lg font-semibold whitespace-nowrap text-on-ticket transition duration-200 hover:shadow-[0_8px_28px] hover:shadow-ticket/60 hover:brightness-110 active:scale-[0.98] sm:min-h-15">
          Analyze Product
        </button>
      </div>
    </form>
  );
}
