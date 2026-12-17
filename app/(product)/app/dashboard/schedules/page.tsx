import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Schedules" };

export default function Page() {
  return (
    <UnderConstruction title="Schedules" backHref="/app/dashboard" backLabel="Back to dashboard" />
  );
}
