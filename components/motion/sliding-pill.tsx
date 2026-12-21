"use client";

import { m } from "motion/react";
import { cn } from "@/lib/utils";
import { springs } from "./springs";

/**
 * The highlight behind the selected item of a group. Render it inside the
 * selected item only; items sharing a `layoutId` slide it from one to the
 * next. Wrap each group in a <LayoutGroup id> so groups don't share it.
 */
export function SlidingPill({ layoutId, className }: { layoutId: string; className?: string }) {
  return (
    <m.span
      layoutId={layoutId}
      transition={springs.snappy}
      aria-hidden
      className={cn("absolute inset-0 -z-10 rounded-md bg-sidebar-accent", className)}
    />
  );
}
