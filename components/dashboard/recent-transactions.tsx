"use client";

import Link from "next/link";
import { CategorySwatch } from "@/components/ledger/category-badge";
import { SignedAmount } from "@/components/ledger/signed-amount";
import { PresenceItem, PresenceList } from "@/components/motion/presence-list";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TransactionList } from "@/lib/contracts/transactions";
import { formatShortDay } from "@/lib/format";

/** The latest few, newest first; a write anywhere slides a new row in. */
export function RecentTransactions({ list, loading }: { list?: TransactionList; loading: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent transactions</CardTitle>
        <CardAction>
          <Link
            href="/dashboard/transactions"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            View all
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-9" />
            ))}
          </div>
        ) : (
          <ul className="flex flex-col">
            <PresenceList>
              {(list?.items ?? []).map((transaction) => (
                <PresenceItem as="li" key={transaction.id} className="flex items-center gap-3 py-2">
                  {transaction.category ? (
                    <CategorySwatch category={transaction.category} className="size-8 rounded-lg [&_svg]:size-4" />
                  ) : (
                    <span aria-hidden className="size-8 shrink-0 rounded-lg border border-dashed" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {transaction.merchant ?? transaction.description ?? "No details"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatShortDay(transaction.occurredOn)}
                      {" · "}
                      {transaction.category?.name ?? "Uncategorized"}
                    </p>
                  </div>
                  <span className="tabular text-sm font-medium">
                    <SignedAmount transaction={transaction} />
                  </span>
                </PresenceItem>
              ))}
            </PresenceList>
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
