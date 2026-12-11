"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/components/ui/dither-shader";

/** The three tones the dots are drawn in: the darkest burgundy, a lighter burgundy, then a muted rose. */
const PALETTE_TOKENS = ["--deepest", "--accent", "--rose"];

/** Tall enough to show the whole cup. A thin strip fills the space instead. */
const WHOLE_PICTURE_MIN_HEIGHT = 250;

/** The dithered product shot. In a tall panel the whole cup shows, straw to price tag. */
export function ProductDither({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<"contain" | "cover" | null>(null);
  const [palette, setPalette] = useState<string[]>([]);

  // The shader draws on a canvas, which can't read CSS variables itself.
  useEffect(() => {
    if (!ref.current) return;
    const style = getComputedStyle(ref.current);
    setPalette(PALETTE_TOKENS.map((token) => style.getPropertyValue(token).trim()));
    setFit(ref.current.getBoundingClientRect().height >= WHOLE_PICTURE_MIN_HEIGHT ? "contain" : "cover");
  }, []);

  return (
    <div ref={ref} className={className}>
      {fit && palette.length > 0 && (
        <DitherShader
          src="/login-product.svg"
          gridSize={3}
          colorMode="custom"
          customPalette={palette}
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
