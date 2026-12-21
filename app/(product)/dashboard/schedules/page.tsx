import { CalendarClock } from "lucide-react";
import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Schedules" };

export default function SchedulesPage() {
  return (
    <UnderConstruction
      icon={CalendarClock}
      title="Recurring payments aren't available yet"
      description="Rent, subscriptions and other repeating payments will be listed here, with what's due next."
      backHref="/dashboard"
      backLabel="Back to overview"
    />
  );
}
