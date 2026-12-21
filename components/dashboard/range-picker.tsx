"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { LayoutGroup } from "motion/react";
import { SlidingPill } from "@/components/motion/sliding-pill";
import type { CashFlowRange } from "@/lib/contracts/analytics";

export const RANGES: { value: CashFlowRange; label: string; short: string }[] = [
  { value: "mtd", label: "This month", short: "Month" },
  { value: "30d", label: "Last 30 days", short: "30D" },
  { value: "90d", label: "Last 90 days", short: "90D" },
  { value: "12m", label: "Last 12 months", short: "12M" },
];

/** One range at a time; the highlight slides to the one picked. */
export function RangePicker({
  value,
  onChange,
}: {
  value: CashFlowRange;
  onChange: (range: CashFlowRange) => void;
}) {
  return (
    <LayoutGroup id="overview-range">
      <ToggleGroup
        value={[value]}
        onValueChange={(next) => {
          // Pressing the current range again would clear it; keep it instead.
          const picked = next.find((range) => range !== value);
          if (picked) onChange(picked as CashFlowRange);
        }}
        aria-label="Date range"
        className="flex w-fit items-center gap-0.5 rounded-lg border bg-muted/60 p-0.5"
      >
        {RANGES.map((range) => {
          const selected = range.value === value;
          return (
            <Toggle
              key={range.value}
              value={range.value}
              aria-label={range.label}
              className="relative isolate h-7 rounded-md px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-pressed:text-foreground"
            >
              {selected && (
                <SlidingPill
                  layoutId="overview-range-pill"
                  className="bg-card shadow-[0_0_0_1px_var(--border)]"
                />
              )}
              <span className="sm:hidden">{range.short}</span>
              <span className="hidden sm:inline">{range.label.replace("Last ", "")}</span>
            </Toggle>
          );
        })}
      </ToggleGroup>
    </LayoutGroup>
  );
}
