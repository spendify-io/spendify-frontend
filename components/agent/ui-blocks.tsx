import { BudgetProgress } from "@/components/ledger/budget-progress";
import type { UiBlock } from "@/lib/contracts/agent";
import type { BudgetStatus } from "@/lib/contracts/budgets";
import { formatDayRange, formatMagnitude, formatMoney } from "@/lib/format";

const PACE_TEXT: Record<BudgetStatus["pace"], string> = {
  ON_TRACK: "On track",
  OVER_PACE: "Ahead of pace",
  OVER_BUDGET: "Over budget",
};

function BudgetGauge({ budget }: { budget: BudgetStatus }) {
  const over = budget.remaining.startsWith("-");
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-medium">{budget.name}</p>
        <p className="shrink-0 text-xs text-muted-foreground">
          {formatDayRange(budget.periodStart, budget.periodEnd)}
        </p>
      </div>
      <p className="tabular">
        <span className="text-lg font-semibold tracking-tight">
          {formatMoney(budget.spent, budget.currency)}
        </span>
        <span className="text-muted-foreground">
          {" "}
          of {formatMoney(budget.amount, budget.currency)}
        </span>
      </p>
      <BudgetProgress budget={budget} />
      <p className="text-xs text-muted-foreground tabular">
        {PACE_TEXT[budget.pace]},{" "}
        {over
          ? `${formatMagnitude(budget.remaining, budget.currency)} over`
          : `${formatMoney(budget.remaining, budget.currency)} left`}
      </p>
    </div>
  );
}

/** Rich results a tool attaches to the chat, drawn by the app. */
export function UiBlockView({ block }: { block: UiBlock }) {
  switch (block.component) {
    case "budget_status":
      return (
        <div className="flex flex-col gap-2">
          {block.props.budgets.map((budget) => (
            <BudgetGauge key={budget.id} budget={budget} />
          ))}
        </div>
      );
  }
}
