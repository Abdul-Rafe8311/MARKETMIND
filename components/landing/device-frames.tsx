import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SHADOW = "shadow-[0_50px_90px_-30px_rgb(0_0_0/0.65)]";

export function Phone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("mx-auto w-[19rem] rounded-[3.2rem] bg-linear-to-br from-ticket via-hero to-ticket p-1 sm:w-[21.5rem]", SHADOW, className)}>
      <div className="rounded-[3rem] bg-black p-2.5">
        <div className="relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[2.4rem] bg-paper px-4 pt-12 pb-5 text-ink">
          <span className="absolute top-2.5 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          {children}
        </div>
      </div>
    </div>
  );
}

export function Laptop({ children }: { children: ReactNode }) {
  return (
    <div>
      <div className={cn("rounded-t-3xl rounded-b-md bg-linear-to-b from-line to-black p-2 sm:p-3", SHADOW)}>
        <div className="overflow-hidden rounded-2xl bg-paper text-ink">{children}</div>
      </div>
      <div className="relative mx-[-4%] h-4 rounded-b-3xl bg-linear-to-b from-muted to-line sm:h-5">
        <span className="absolute top-0 left-1/2 h-1.5 w-[16%] -translate-x-1/2 rounded-b-lg bg-line" />
      </div>
    </div>
  );
}

/** An app window, or a sheet of it lifted off the page. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-3xl border border-edge bg-paper p-5 text-ink sm:p-7", SHADOW, className)}>{children}</div>;
}
