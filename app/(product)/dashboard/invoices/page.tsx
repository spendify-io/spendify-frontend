import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage() {
  return (
    <UnderConstruction
      icon={FileText}
      title="Invoices aren't available yet"
      description="You'll create invoices, send them to clients and see which are paid or overdue here."
      backHref="/dashboard"
      backLabel="Back to overview"
    />
  );
}
