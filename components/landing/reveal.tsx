"use client";

import * as m from "framer-motion/m";
import type { ReactNode } from "react";

const TAGS = { div: m.div, li: m.li };
const STAGGER = 0.08;

type RevealProps = {
  as?: keyof typeof TAGS;
  /** Place in a group: later items arrive later. */
  index?: number;
  className?: string;
  children: ReactNode;
};

/** Fades and slides up the first time it's scrolled into view. */
export function Reveal({ as = "div", index = 0, className, children }: RevealProps) {
  const Tag = TAGS[as];
  return (
    <Tag
      data-motion
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1], delay: index * STAGGER }}
    >
      {children}
    </Tag>
  );
}
