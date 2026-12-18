import { cn } from "cn";
import type { BudgetStatus } from "@/lib/contracts/budgets";

const BAR_COLORS: Record<BudgetStatus["pace"], string> = {
  ON_TRACK: "bg-primary",
  OVER_PACE: "bg-amber-500",
  OVER_BUDGET: "bg-destructive",
};

/**
 * How much of the limit is spent, with a tick where spending would be at an
 * even pace today. Past the tick means spending is running ahead.
 */
export function BudgetProgress({ budget, className }: { budget: BudgetStatus; className?: string }) {
  const used = Math.min(budget.percentUsed, 100);
  const paceMark = budget.state === "ACTIVE" ? Math.min(budget.percentElapsed, 100) : null;
  return (
    <div
      role="meter"
      aria-label={`${budget.name} spending`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(budget.percentUsed)}
      aria-valuetext={`${budget.percentUsed}% of the limit spent`}
      className={cn("relative h-2.5 w-full rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", BAR_COLORS[budget.pace])}
        style={{ width: `${used}%` }}
      />
      {paceMark !== null && paceMark > 0 && paceMark < 100 && (
        <span
          aria-hidden
          title="Where spending would be at an even pace today"
          className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground/70"
          style={{ left: `${paceMark}%` }}
        />
      )}
    </div>
  );
}
