"use client";

import Image from "next/image";
import { useState } from "react";

const WIDTH = 1870;
const HEIGHT = 562;

/** A store button that isn't live yet. Not a link: it only says the app is coming. A missing picture falls back to plain text. */
export function StoreBadge({ src, alt }: { src: string; alt: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div aria-disabled="true" className="w-[150px] cursor-default select-none">
      {broken ? (
        <p className="grid h-[45px] place-items-center rounded-full border border-line px-3 text-center text-sm text-muted">{alt}</p>
      ) : (
        <Image src={src} alt={alt} width={WIDTH} height={HEIGHT} sizes="150px" draggable={false} onError={() => setBroken(true)} className="h-auto w-full" />
      )}
    </div>
  );
}
