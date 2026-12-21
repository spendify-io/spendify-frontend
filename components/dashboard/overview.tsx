"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useCashFlow } from "@/hooks/use-analytics";
import { useTransactions } from "@/hooks/use-ledger";
import type { CashFlowRange } from "@/lib/contracts/analytics";
import { errorMessage } from "@/lib/form-errors";
import { CashFlowPanel } from "./cash-flow-panel";
import { GetStarted } from "./get-started";
import { NeedsAttention } from "./needs-attention";
import { RangePicker } from "./range-picker";
import { RecentTransactions } from "./recent-transactions";
import { TopCategories } from "./top-categories";

export function Overview() {
  const [range, setRange] = useState<CashFlowRange>("mtd");
  const recent = useTransactions({ limit: 6 });
  const isNew = recent.data?.total === 0;
  const flow = useCashFlow(range);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          {!isNew && flow.data && (
            <p className="mt-1 text-muted-foreground">
              Posted income and spending in {flow.data.currency}.
            </p>
          )}
        </div>
        {!isNew && <RangePicker value={range} onChange={setRange} />}
      </header>

      {isNew ? (
        <GetStarted />
      ) : flow.isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Totals didn&apos;t load</EmptyTitle>
            <EmptyDescription>{errorMessage(flow.error)}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => flow.refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : !flow.data ? (
        <Skeleton className="h-[26rem] rounded-xl" />
      ) : (
        <>
          <CashFlowPanel flow={flow.data} refreshing={flow.isPlaceholderData} />
          <div className="grid gap-6 lg:grid-cols-2">
            <NeedsAttention />
            <TopCategories
              from={flow.data.totals.from}
              to={flow.data.totals.to}
              currency={flow.data.currency}
            />
          </div>
          <RecentTransactions list={recent.data} loading={recent.isPending} />
        </>
      )}
    </div>
  );
}
