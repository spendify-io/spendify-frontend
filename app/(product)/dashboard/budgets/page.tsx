import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetsView } from "@/components/ledger/budgets-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Budgets" };

export default function BudgetsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
      <BudgetsView />
    </Suspense>
  );
}
