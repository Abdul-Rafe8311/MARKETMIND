"use client";

import * as m from "framer-motion/m";
import type { Variants } from "framer-motion";

const STAGGER = 0.08;
const WORD_SECONDS = 0.5;

const WORD: Variants = {
  hidden: { opacity: 0, filter: "blur(8px)" },
  shown: (order: number) => ({
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: WORD_SECONDS, ease: "easeOut", delay: order * STAGGER },
  }),
};

type TextGenerateProps = {
  /** The heading's lines. Each line is its own block, so the line breaks stay where the page puts them. */
  lines: string[];
  className?: string;
  lineClassName?: string;
};

/** A heading whose words fade in and sharpen one after another, once, when it scrolls into view. Reduced motion shows it whole. */
export function TextGenerate({ lines, className, lineClassName }: TextGenerateProps) {
  let order = 0;
  return (
    <m.h1
      aria-label={lines.join(" ")}
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
    >
      {lines.map((line) => (
        <span key={line} className={lineClassName}>
          {line.split(" ").map((word, index) => (
            <span key={`${word}-${index}`}>
              {index > 0 && " "}
              <m.span
                data-motion
                variants={WORD}
                custom={order++}
                className="motion-reduce:opacity-100! motion-reduce:filter-none!"
              >
                {word}
              </m.span>
            </span>
          ))}
        </span>
      ))}
    </m.h1>
  );
}
