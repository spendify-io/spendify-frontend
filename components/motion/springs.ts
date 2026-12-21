import type { Transition } from "motion/react";

/**
 * The spring presets. Motion answers an action, so it should settle fast:
 * `snappy` for indicators that follow the pointer or route, `gentle` for
 * content that arrives.
 */
export const springs = {
  snappy: { type: "spring", stiffness: 520, damping: 42, mass: 0.8 },
  gentle: { type: "spring", stiffness: 260, damping: 30 },
} satisfies Record<string, Transition>;
