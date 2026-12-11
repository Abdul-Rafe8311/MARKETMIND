import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SHADOW = "shadow-[0_50px_90px_-30px_rgb(42_6_16/0.55)]";

type PhoneProps = { className?: string; screenClassName?: string; children: ReactNode };

export function Phone({ className, screenClassName, children }: PhoneProps) {
  return (
    <div className={cn("mx-auto w-[19rem] rounded-[3.2rem] bg-linear-to-br from-frame-light to-frame p-1 sm:w-[21.5rem]", SHADOW, className)}>
      <div className="rounded-[3rem] bg-frame p-2.5">
        <div className={cn("relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[2.4rem] tone-light px-4 pt-12 pb-5", screenClassName)}>
          <span className="absolute top-2.5 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-frame" />
          {children}
        </div>
      </div>
    </div>
  );
}

/** An app window, or a sheet of it lifted off the page. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("tone-light rounded-3xl border border-line p-5 sm:p-7", SHADOW, className)}>{children}</div>;
}
