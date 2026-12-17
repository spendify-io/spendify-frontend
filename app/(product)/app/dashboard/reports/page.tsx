import type { Metadata } from "next";
import { FeatureHero } from "@/components/feature-hero";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <FeatureHero
      image={{ src: "/assets/reports.png", width: 640, height: 599, alt: "" }}
      title="Expense & Income Tracking"
      description="Track expenses and income from any source, even from offline sources. An overview of your financial situation can be found in the Dashboard."
      action="New expenses"
      note="Expense tracking is on its way."
    />
  );
}
