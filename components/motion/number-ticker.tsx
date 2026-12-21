"use client";

import { animate, m, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useState } from "react";

/**
 * A figure that counts to its new value when the value changes, so an
 * update reads as movement. The first render shows the value as it is.
 *
 * `format` draws the in-between frames; `exact` (when given) is what shows
 * at rest, so a decimal string from the API is displayed as sent, never as a
 * float. `format` should be stable (module level or memoized).
 */
export function NumberTicker({
  value,
  format,
  exact,
  className,
}: {
  value: number;
  format: (value: number) => string;
  exact?: string;
  className?: string;
}) {
  const current = useMotionValue(value);
  const frames = useTransform(current, format);
  const reduce = useReducedMotion();
  const [target, setTarget] = useState(value);
  const [counting, setCounting] = useState(false);
  // A new value starts the count in the same render, so the old figure never
  // flashes to the new one and back.
  if (target !== value) {
    setTarget(value);
    setCounting(!reduce);
  }

  useEffect(() => {
    // A tween, not a spring: money that overshoots and comes back reads as a
    // wrong number for a moment.
    const controls = animate(current, value, {
      duration: reduce ? 0 : 0.6,
      ease: [0.22, 1, 0.36, 1],
      onComplete: () => setCounting(false),
    });
    return () => controls.stop();
  }, [current, value, reduce]);

  return <m.span className={className}>{counting ? frames : (exact ?? format(value))}</m.span>;
}
