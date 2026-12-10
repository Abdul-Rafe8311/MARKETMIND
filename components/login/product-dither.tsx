"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/components/ui/dither-shader";

type Duotone = { dark: string; light: string };

/** A dithered product shot in the theme's own colours. */
export function ProductDither({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [colours, setColours] = useState<Duotone | null>(null);

  // The shader draws on a canvas, which can't read CSS variables itself.
  useEffect(() => {
    if (!ref.current) return;
    const style = getComputedStyle(ref.current);
    const read = (name: string) => style.getPropertyValue(name).trim();
    setColours({ dark: read("--panel"), light: read("--ticket") });
  }, []);

  return (
    <div ref={ref} className={className}>
      {colours && (
        <DitherShader
          src="/login-product.svg"
          gridSize={3}
          colorMode="duotone"
          primaryColor={colours.dark}
          secondaryColor={colours.light}
          threshold={0.1}
          className="animate-appear"
        />
      )}
    </div>
  );
}
