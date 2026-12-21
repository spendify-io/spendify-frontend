"use client";

import { AnimatePresence, m } from "motion/react";
import type { ReactNode } from "react";
import { springs } from "./springs";

/**
 * Fades items in as they arrive and out as they leave. Items already there on
 * first render don't animate, so only a change (a new row, a resolved card)
 * moves. No layout animation: the page reflows for other reasons (the
 * assistant panel opening), and rows sliding for those reads as noise.
 */
export function PresenceList({ children }: { children: ReactNode }) {
  return <AnimatePresence initial={false}>{children}</AnimatePresence>;
}

/** One item of a PresenceList. Give it a stable `key`. */
export function PresenceItem({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
}) {
  const Item = as === "li" ? m.li : m.div;
  return (
    <Item
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={springs.gentle}
      className={className}
    >
      {children}
    </Item>
  );
}
