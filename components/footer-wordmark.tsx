"use client";

import { useLayoutEffect, useRef, useState } from "react";

const WIDTH = 1000;
const FONT_SIZE = 175;
const BASELINE = 124;
const HEIGHT = 128;

/** The brand name across the full width of the footer, fading out toward the bottom. The box is fitted to the measured text once the font is in, so the last letter is never cut. */
export function FooterWordmark() {
  const text = useRef<SVGTextElement>(null);
  const [width, setWidth] = useState(WIDTH);

  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    const fit = () => setWidth(Math.ceil(element.getBBox().width));
    fit();
    document.fonts.ready.then(fit);
  }, []);

  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden className="mt-8 block h-auto w-full">
      <defs>
        <linearGradient id="footer-wordmark-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <text
        ref={text}
        x="0"
        y={BASELINE}
        textLength={WIDTH}
        lengthAdjust="spacingAndGlyphs"
        fill="url(#footer-wordmark-fade)"
        fontSize={FONT_SIZE}
        className="type-display"
      >
        MARKETMIND
      </text>
    </svg>
  );
}
