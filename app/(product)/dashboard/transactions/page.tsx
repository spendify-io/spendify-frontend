import type { Metadata } from "next";
import { Suspense } from "react";
import { TransactionsLedger } from "@/components/ledger/transactions-ledger";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage() {
  return (
    <Suspense fallback={<LedgerSkeleton />}>
      <TransactionsLedger />
    </Suspense>
  );
}

function LedgerSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <Skeleton className="h-12 w-72" />
      <Skeleton className="h-8 w-full max-w-2xl" />
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}
