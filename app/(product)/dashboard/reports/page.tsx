import { ChartSpline } from "lucide-react";
import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <UnderConstruction
      icon={ChartSpline}
      title="Reports aren't here yet"
      description="Spending by category and month will be charted here. Until then, the assistant can total things up: try “How much did I spend on food last month?”"
      backHref="/dashboard/transactions"
      backLabel="View transactions"
    />
  );
}
