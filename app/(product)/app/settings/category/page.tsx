import type { Metadata } from "next";
import { UnderConstruction } from "@/components/under-construction";

export const metadata: Metadata = { title: "Category" };

export default function Page() {
  return <UnderConstruction title="Category" backHref="/app/settings" backLabel="Back to settings" />;
}
