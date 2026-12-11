"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/components/ui/dither-shader";

/** Dark burgundy, burgundy, then blush: the three tones the dots are drawn in. */
const PALETTE = ["#1a0a10", "#7a1f3d", "#f7bdc9"];

/** Tall enough to show the whole cup. A thin strip fills the space instead. */
const WHOLE_PICTURE_MIN_HEIGHT = 250;

/** The dithered product shot. In a tall panel the whole cup shows, straw to price tag. */
export function ProductDither({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<"contain" | "cover" | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    setFit(ref.current.getBoundingClientRect().height >= WHOLE_PICTURE_MIN_HEIGHT ? "contain" : "cover");
  }, []);

  return (
    <div ref={ref} className={className}>
      {fit && (
        <DitherShader
          src="/login-product.svg"
          gridSize={3}
          colorMode="custom"
          customPalette={PALETTE}
          backgroundColor="transparent"
          objectFit={fit}
          brightness={0.2}
          contrast={1.2}
          threshold={0.1}
          className="animate-appear"
        />
      )}
    </div>
  );
}
