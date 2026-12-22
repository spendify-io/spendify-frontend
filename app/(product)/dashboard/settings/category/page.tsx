import type { Metadata } from "next";
import { Suspense } from "react";
import { CategorySettings } from "@/components/ledger/category-settings";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Categories" };

export default function CategoryPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-3xl rounded-xl" />}>
      <CategorySettings />
    </Suspense>
  );
}
