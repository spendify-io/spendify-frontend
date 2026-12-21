import { ChevronRight, PiggyBank, Plus, SlidersHorizontal, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AskAssistantItem } from "@/components/shell/ask-assistant-item";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";

export const metadata: Metadata = { title: "Overview" };

const firstSteps: { title: string; description: string; href: string; icon: LucideIcon }[] = [
  {
    title: "Add a transaction",
    description: "Record an expense or some income by hand.",
    href: "/dashboard/transactions?new=1",
    icon: Plus,
  },
  {
    title: "Set a monthly budget",
    description: "See early when a category is spending faster than planned.",
    href: "/dashboard/budgets",
    icon: PiggyBank,
  },
  {
    title: "Check your currency and time zone",
    description: "Totals use your home currency; months follow your time zone.",
    href: "/dashboard/settings/preferences",
    icon: SlidersHorizontal,
  },
];

export default function OverviewPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-muted-foreground">
          Your totals, budgets and anything that needs a decision will gather here as you add
          transactions.
        </p>
      </header>
      <section aria-labelledby="first-steps" className="flex flex-col gap-3">
        <h2 id="first-steps" className="text-sm font-medium text-muted-foreground">
          Get started
        </h2>
        <ItemGroup className="gap-2">
          {firstSteps.map((step) => (
            <Item
              key={step.href}
              variant="outline"
              className="bg-card"
              render={<Link href={step.href} />}
            >
              <ItemMedia variant="icon">
                <step.icon />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{step.title}</ItemTitle>
                <ItemDescription>{step.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="size-4 text-muted-foreground" />
              </ItemActions>
            </Item>
          ))}
          <AskAssistantItem />
        </ItemGroup>
      </section>
    </div>
  );
}
