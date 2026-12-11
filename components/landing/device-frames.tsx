"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SHADOW = "shadow-[0_50px_90px_-30px_rgb(42_6_16/0.55)]";

export function Phone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("mx-auto w-[19rem] rounded-[3.2rem] bg-linear-to-br from-frame-light to-frame p-1 sm:w-[21.5rem]", SHADOW, className)}>
      <div className="rounded-[3rem] bg-frame p-2.5">
        <div className="relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[2.4rem] tone-light px-4 pt-12 pb-5">
          <span className="absolute top-2.5 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-frame" />
          {children}
        </div>
      </div>
    </div>
  );
}

/** The picture inside the screen is drawn at this size, then scaled to fit. */
const SCREEN_W = 880;
const SCREEN_H = 536;

/** Each row is a list of key widths, out of 28 columns. */
const KEY_ROWS = [
  Array<number>(14).fill(2),
  Array<number>(14).fill(2),
  [3, ...Array<number>(11).fill(2), 3],
  [4, ...Array<number>(10).fill(2), 4],
  [2, 2, 2, 3, 12, 3, 2, 2],
];

function Keyboard() {
  return (
    <div className="flex flex-col gap-[1.1%]">
      {KEY_ROWS.map((widths, row) => (
        <div key={row} className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-[0.9%]">
          {widths.map((span, key) => (
            <span
              key={key}
              style={{ gridColumn: `span ${span}` }}
              className={cn("rounded-[18%/30%] bg-key shadow-[0_1px_0_var(--color-deck-dark),0_2px_2px_rgb(42_6_16/0.25)]", row === 0 ? "h-[2.6cqw]" : "h-[5.4cqw]")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** A laptop in three-quarter view. The lid opens once, then the screen lights up. */
export function Laptop({ children }: { children: ReactNode }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.62);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const fit = () => setScale(screen.clientWidth / SCREEN_W);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(screen);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-[3%] [container-type:inline-size]">
      <span aria-hidden className="absolute inset-x-[4%] bottom-0 h-[6%] rounded-[50%] bg-deepest/45 blur-xl" />
      <div className="animate-laptop-float">
        <div className="[transform:perspective(1800px)_rotateY(-10deg)_rotateX(5deg)]">
          <div
            className="animate-lid-open relative aspect-[16/10] origin-bottom rounded-t-[2.4%/3.8%] rounded-b-[0.6%] bg-linear-to-b from-frame-mid to-frame p-[2%] shadow-[0_0_0_1px_var(--color-frame-mid)]"
          >
            <span aria-hidden className="absolute top-[0.9%] left-1/2 size-[0.9%] -translate-x-1/2 rounded-full bg-frame-light" />
            <div ref={screenRef} className="tone-light relative h-full overflow-hidden rounded-[1.2%/2%]">
              <div className="animate-screen-on origin-top-left" style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})` }}>
                {children}
              </div>
            </div>
          </div>
          <div aria-hidden className="relative z-10 h-[1.6cqw] bg-linear-to-b from-frame to-frame-mid" />
          <div aria-hidden className="relative -mt-px w-full" style={{ aspectRatio: "16 / 5.1" }}>
            <div className="absolute inset-x-0 top-0 [transform-origin:top] [transform:perspective(4500px)_rotateX(60deg)]" style={{ aspectRatio: "16 / 10.2" }}>
              <div className="absolute inset-0 rounded-b-[4%/6%] border border-frame-light/30 bg-linear-to-b from-deck-dark via-deck to-deck" />
              <div className="absolute inset-x-[5%] top-[6%]">
                <Keyboard />
              </div>
              <span className="absolute bottom-[7%] left-1/2 h-[19%] w-[34%] -translate-x-1/2 rounded-[8%/14%] border border-deck-dark bg-deck shadow-[inset_0_1px_2px_rgb(42_6_16/0.18)]" />
              <span className="absolute bottom-0 left-1/2 h-[3%] w-[16%] -translate-x-1/2 rounded-t-[40%] bg-deck-dark" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** An app window, or a sheet of it lifted off the page. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("tone-light rounded-3xl border border-line p-5 sm:p-7", SHADOW, className)}>{children}</div>;
}
