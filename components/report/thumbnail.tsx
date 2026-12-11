"use client";

import { Package } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const SIZE = 64;

/** A listing's picture, or a plain box when there isn't one or it won't load. */
export function Thumbnail({ src }: { src: string | null | undefined }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-white">
      {src && !failed ? (
        <Image
          src={src}
          alt=""
          width={SIZE}
          height={SIZE}
          // They come from any store, so they can't go through our optimiser.
          unoptimized
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-contain"
        />
      ) : (
        <span className="grid size-full place-items-center bg-shelf">
          <Package aria-hidden className="size-6 text-muted" />
        </span>
      )}
    </span>
  );
}
