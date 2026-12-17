import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Budgets" };

export default function Page() {
  return (
    <UnderConstruction title="Budgets" backHref="/app/dashboard" backLabel="Back to dashboard" />
  );
}
