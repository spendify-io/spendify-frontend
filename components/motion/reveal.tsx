"use client";

import { m, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { springs } from "./springs";

const group: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: springs.gentle },
};

/**
 * Brings its RevealItems up one after another the first time the group
 * scrolls into view. Use it once per page.
 *
 * The server and the browser render the same hidden start, so hydration
 * never leaves a stale inline style behind. People who ask for less motion
 * get the items in place straight away: the motion-reduce classes on
 * RevealItem beat the inline styles Motion writes.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      variants={group}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </m.div>
  );
}

export function RevealItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={cn("motion-reduce:opacity-100! motion-reduce:transform-none!", className)}
      variants={item}
    >
      {children}
    </m.div>
  );
}
