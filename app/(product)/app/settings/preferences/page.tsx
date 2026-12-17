import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Preferences" };

export default function Page() {
  return <UnderConstruction title="Preferences" backHref="/app/settings" backLabel="Back to settings" />;
}
