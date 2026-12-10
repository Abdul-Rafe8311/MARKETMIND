"use client";

import { useEffect, useState } from "react";

const CHARACTER_MS = 22;

/** Types text out, and carries on when more is added to the end. */
export function useTyped(text: string): string {
  const [length, setLength] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setLength(text.length);
    const timer = setInterval(() => {
      setLength((current) => {
        if (current >= text.length) clearInterval(timer);
        return Math.min(current + 1, text.length);
      });
    }, CHARACTER_MS);
    return () => clearInterval(timer);
  }, [text]);
  return text.slice(0, length);
}
