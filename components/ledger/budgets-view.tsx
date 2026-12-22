"use client";

import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { EllipsisVertical, Pencil, PiggyBank, Plus, Trash2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { ledgerKeys, toastWithUndo, useBudgets, useCategories } from "@/hooks/use-ledger";
import { budgetsApi } from "@/lib/api/ledger";
import type { BudgetStatus } from "@/lib/contracts/budgets";
import { formatDay, formatDayRange, formatMagnitude, formatMoney } from "@/lib/format";
import { errorMessage } from "@/lib/form-errors";
import { BudgetDialog, PERIOD_LABELS } from "./budget-dialog";
import { BudgetProgress } from "./budget-progress";
import { CategorySwatch } from "./category-badge";

export function BudgetsView() {
  const budgets = useBudgets();
  const categories = useCategories(true);
  const client = useQueryClient();
  const [dialog, setDialog] = useState<{ open: boolean; budget: BudgetStatus | null }>({
    open: false,
    budget: null,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ledgerKeys.budgets });

  async function remove(budget: BudgetStatus) {
    try {
      await budgetsApi.remove(budget.id);
      await refresh();
      toastWithUndo({
        title: `Deleted ${budget.name}`,
        undo: async () => {
          await budgetsApi.restore(budget.id);
          await refresh();
        },
      });
    } catch (error) {
      toast.add({ type: "error", title: "Couldn't delete the budget", description: errorMessage(error) });
    }
  }

  const list = budgets.data ?? [];
  const openDialog = (budget: BudgetStatus | null) => setDialog({ open: true, budget });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>
          <p className="mt-1 text-muted-foreground">Limits for each period, and how this one is going.</p>
        </div>
        <Button onClick={() => openDialog(null)}>
          <Plus data-icon="inline-start" />
          New budget
        </Button>
      </header>

      {budgets.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : budgets.isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Budgets didn&apos;t load</EmptyTitle>
            <EmptyDescription>{errorMessage(budgets.error)}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => budgets.refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : list.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PiggyBank />
            </EmptyMedia>
            <EmptyTitle>No budgets yet</EmptyTitle>
            <EmptyDescription>
              Set a monthly limit for groceries, dining or everything, and see how fast it goes.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => openDialog(null)}>
              <Plus data-icon="inline-start" />
              New budget
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((budget) => (
            <li key={budget.id}>
              <BudgetCard budget={budget} onEdit={() => openDialog(budget)} onDelete={() => remove(budget)} />
            </li>
          ))}
        </ul>
      )}

      <BudgetDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        budget={dialog.budget}
        categories={categories.data ?? []}
        onSaved={async (budget, created) => {
          await refresh();
          toast.add({ type: "success", title: created ? `Created ${budget.name}` : "Changes saved" });
        }}
      />
    </div>
  );
}

const PACE_TEXT: Record<BudgetStatus["pace"], string> = {
  ON_TRACK: "On track",
  OVER_PACE: "Ahead of pace",
  OVER_BUDGET: "Over budget",
};

function BudgetCard({
  budget,
  onEdit,
  onDelete,
}: {
  budget: BudgetStatus;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const over = budget.pace === "OVER_BUDGET";
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start gap-3">
        {budget.category ? (
          <CategorySwatch category={budget.category} className="size-9 rounded-lg [&_svg]:size-4.5" />
        ) : (
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <PiggyBank className="size-4.5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{budget.name}</h2>
          <p className="truncate text-sm text-muted-foreground">
            {[PERIOD_LABELS[budget.period], budget.category?.name ?? "All expenses"]
              .filter((part) => part !== budget.name)
              .join(" · ")}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${budget.name}`} />}>
            <EllipsisVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={onEdit}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="tabular">
          <span className="text-2xl font-semibold tracking-tight">{formatMoney(budget.spent, budget.currency)}</span>
          <span className="text-muted-foreground"> of {formatMoney(budget.amount, budget.currency)}</span>
        </p>
        <BudgetProgress budget={budget} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className={over ? "font-medium text-over" : "text-muted-foreground"}>
            {over
              ? `${formatMagnitude(budget.remaining, budget.currency)} over`
              : `${formatMoney(budget.remaining, budget.currency)} left`}
          </span>
          <BudgetState budget={budget} />
        </div>
        <BurnRate budget={budget} />
        <p className="text-xs text-muted-foreground">
          {budget.state === "UPCOMING"
            ? `Starts ${formatDay(budget.startsOn)}`
            : budget.state === "ENDED"
              ? `Ended ${formatDay(budget.endsOn ?? budget.periodEnd)}`
              : `${formatDayRange(budget.periodStart, budget.periodEnd)} · ${Math.round(budget.percentElapsed)}% of the period gone`}
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * Where this period ends up if spending carries on at today's daily rate.
 * Amber once that lands past the limit, before it actually gets there; once
 * over, the red line above already says so.
 */
function BurnRate({ budget }: { budget: BudgetStatus }) {
  if (budget.state !== "ACTIVE" || budget.daysLeft === 0 || Number(budget.spent) === 0) return null;
  const overshoot = budget.pace !== "OVER_BUDGET" && Number(budget.projectedSpend) > Number(budget.amount);
  const projected = formatMoney(budget.projectedSpend, budget.currency);
  const end = formatDay(budget.periodEnd);
  return (
    <p className={cn("text-sm", overshoot ? "text-attention" : "text-muted-foreground")}>
      {overshoot && <TrendingUp aria-hidden className="mr-1.5 inline size-4 align-[-3px]" />}
      At this pace, {projected} by {end}
      {overshoot ? `, past the ${formatMoney(budget.amount, budget.currency)} limit` : ""}.
    </p>
  );
}

function BudgetState({ budget }: { budget: BudgetStatus }) {
  if (budget.state !== "ACTIVE") {
    return <Badge variant="outline">{budget.state === "UPCOMING" ? "Upcoming" : "Ended"}</Badge>;
  }
  if (budget.pace === "OVER_BUDGET") return <Badge variant="outline" className="border-over/40 text-over">{PACE_TEXT.OVER_BUDGET}</Badge>;
  if (budget.pace === "OVER_PACE") {
    return (
      <Badge variant="outline" className="border-attention/40 text-attention">
        {PACE_TEXT.OVER_PACE}
      </Badge>
    );
  }
  if (budget.alert) {
    return (
      <Badge variant="outline" className="border-attention/40 text-attention">
        Reached {budget.alertAtPct}%
      </Badge>
    );
  }
  return <Badge variant="secondary">{PACE_TEXT.ON_TRACK}</Badge>;
}
