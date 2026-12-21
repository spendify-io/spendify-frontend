"use client";

import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { CategorySwatch } from "@/components/ledger/category-badge";
import { springs } from "@/components/motion/springs";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/hooks/use-ledger";
import { useSpending } from "@/hooks/use-analytics";
import { formatMoney } from "@/lib/format";

const LIMIT = 5;

/**
 * Where the money went in the chosen range, largest first. One hue for every
 * bar: the length is the message, so color doesn't rank anything.
 */
export function TopCategories({
  from,
  to,
  currency,
}: {
  from: string;
  to: string;
  currency: string;
}) {
  const spending = useSpending({ from, to, groupBy: "category", type: "EXPENSE", limit: 20 });
  const categories = useCategories(true);
  const reduce = useReducedMotion();

  const groups = (spending.data?.groups ?? []).filter((group) => group.currency === currency);
  const top = groups.slice(0, LIMIT);
  const largest = Math.max(...top.map((group) => Number(group.total)), 0);
  const byId = new Map((categories.data ?? []).map((category) => [category.id, category]));

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Top spending categories</CardTitle>
        <CardAction>
          <Link
            href="/dashboard/transactions"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            All transactions
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {spending.isPending ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-9" />
            ))}
          </div>
        ) : top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No spending in this range yet.</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {top.map((group) => {
              const category = group.key ? byId.get(group.key) : undefined;
              const width = largest > 0 ? (Number(group.total) / largest) * 100 : 0;
              return (
                <li key={group.key ?? "none"} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    {category ? (
                      <CategorySwatch category={category} className="size-5 rounded-[5px] [&_svg]:size-3" />
                    ) : (
                      <span aria-hidden className="size-5 shrink-0 rounded-[5px] border border-dashed" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{group.label}</span>
                    <span className="tabular font-medium">{formatMoney(group.total, group.currency)}</span>
                    <span className="tabular w-11 text-right text-muted-foreground">{Math.round(group.share)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted" aria-hidden>
                    <m.div
                      className="h-full rounded-full bg-chart-1"
                      initial={false}
                      animate={{ width: `${Math.max(width, 1.5)}%` }}
                      transition={reduce ? { duration: 0 } : springs.gentle}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {groups.length > LIMIT && (
          <p className="mt-4 text-sm text-muted-foreground">
            And {groups.length - LIMIT} more {groups.length - LIMIT === 1 ? "category" : "categories"}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
