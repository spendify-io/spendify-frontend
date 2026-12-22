"use client";

import { Archive, ArchiveRestore, EllipsisVertical, Pencil, Plus, Tags } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { toastWithUndo, useCategories, useRefreshCategories } from "@/hooks/use-ledger";
import { categoriesApi } from "@/lib/api/ledger";
import type { Category, CategoryKind } from "@/lib/contracts/categories";
import { errorMessage } from "@/lib/form-errors";
import { CategorySwatch } from "./category-badge";
import { CategoryDialog } from "./category-dialog";

/** Top-level categories by name, each followed by its subcategories. */
function ordered(categories: Category[]): { category: Category; nested: boolean }[] {
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name);
  const ids = new Set(categories.map((c) => c.id));
  // A child whose parent is hidden (archived) shows at the top level.
  const top = categories.filter((c) => !c.parentId || !ids.has(c.parentId)).sort(byName);
  return top.flatMap((category) => [
    { category, nested: false },
    ...categories
      .filter((c) => c.parentId === category.id)
      .sort(byName)
      .map((child) => ({ category: child, nested: true })),
  ]);
}

export function CategorySettings() {
  const initialKind: CategoryKind = useSearchParams().get("kind") === "INCOME" ? "INCOME" : "EXPENSE";
  const [kind, setKind] = useState<CategoryKind>(initialKind);
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; category: Category | null }>({
    open: false,
    category: null,
  });
  const categories = useCategories(true);
  const refresh = useRefreshCategories();
  const all = categories.data ?? [];

  async function setArchived(category: Category, archived: boolean) {
    try {
      if (archived) {
        await categoriesApi.archive(category.id);
        await refresh();
        toastWithUndo({
          title: `Archived ${category.name}`,
          description: "Its transactions keep it. It won't be offered for new ones.",
          undo: async () => {
            await categoriesApi.restore(category.id);
            await refresh();
          },
        });
      } else {
        await categoriesApi.restore(category.id);
        await refresh();
        toast.add({ type: "success", title: `Restored ${category.name}` });
      }
    } catch (error) {
      toast.add({ type: "error", title: "Couldn't change the category", description: errorMessage(error) });
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="mt-1 text-muted-foreground">How transactions are grouped in budgets and reports.</p>
        </div>
        <Button onClick={() => setDialog({ open: true, category: null })}>
          <Plus data-icon="inline-start" />
          New category
        </Button>
      </header>

      <Tabs value={kind} onValueChange={(value) => setKind(value as CategoryKind)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="EXPENSE">Expense</TabsTrigger>
            <TabsTrigger value="INCOME">Income</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Switch id="show-archived" checked={showArchived} onCheckedChange={setShowArchived} />
            <Label htmlFor="show-archived">Show archived</Label>
          </div>
        </div>
        {(["EXPENSE", "INCOME"] as const).map((tab) => {
          const visible = all.filter((c) => c.kind === tab && (showArchived || !c.archivedAt));
          return (
            <TabsContent key={tab} value={tab} className="mt-4">
              {categories.isPending ? (
                <Skeleton className="h-80 w-full rounded-xl" />
              ) : visible.length === 0 ? (
                <Empty className="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Tags />
                    </EmptyMedia>
                    <EmptyTitle>No {tab === "EXPENSE" ? "expense" : "income"} categories</EmptyTitle>
                    <EmptyDescription>Create one to start grouping transactions.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {ordered(visible).map(({ category, nested }) => (
                    <li key={category.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className={nested ? "w-6 shrink-0" : "hidden"} aria-hidden />
                      <CategorySwatch category={category} className={category.archivedAt ? "opacity-50" : undefined} />
                      <span className={category.archivedAt ? "truncate text-muted-foreground" : "truncate font-medium"}>
                        {category.name}
                      </span>
                      {category.archivedAt && <Badge variant="outline">Archived</Badge>}
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label={`Actions for ${category.name}`} />
                          }
                        >
                          <EllipsisVertical />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => setDialog({ open: true, category })}>
                            <Pencil />
                            Edit
                          </DropdownMenuItem>
                          {category.archivedAt ? (
                            <DropdownMenuItem onClick={() => setArchived(category, false)}>
                              <ArchiveRestore />
                              Restore
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => setArchived(category, true)}>
                              <Archive />
                              Archive
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      <CategoryDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        category={dialog.category}
        kind={kind}
        categories={all}
        onSaved={async (category, created) => {
          await refresh();
          toast.add({ type: "success", title: created ? `Created ${category.name}` : "Changes saved" });
        }}
      />
    </div>
  );
}
