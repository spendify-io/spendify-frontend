"use client";

import type {
  PaginationState,
  RowSelectionState,
  Updater,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  ReceiptText,
  Search,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAgentSelection } from "@/components/agent/agent-provider";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useDocument } from "@/hooks/use-documents";
import {
  useCategories,
  useTransactions,
  useTransactionUndoToast,
} from "@/hooks/use-ledger";
import { transactionsApi, type TransactionQuery } from "@/lib/api/ledger";
import type { Category } from "@/lib/contracts/categories";
import type { Transaction, TxnSource, TxnType } from "@/lib/contracts/transactions";
import { parseFilterPhrase, phraseHasFilters, type PhraseFilters } from "@/lib/filter-phrase";
import { formatDayRange, todayIso } from "@/lib/format";
import { errorMessage } from "@/lib/form-errors";
import { CategoryBadge } from "./category-badge";
import { CategorySelect } from "./category-select";
import { TransactionSheet } from "./transaction-sheet";
import { TransactionsTable } from "./transactions-table";

const PAGE_SIZE = 25;

const PHRASE_TYPES: Record<NonNullable<PhraseFilters["type"]>, string> = {
  EXPENSE: "expenses",
  INCOME: "income",
  TRANSFER: "transfers",
};

/** "expenses in Groceries, last month (Nov 1 – Nov 30), matching “uber”" */
function describePhrase(phrase: PhraseFilters): string {
  const parts: string[] = [];
  if (phrase.type) parts.push(PHRASE_TYPES[phrase.type]);
  if (phrase.categoryName) parts.push(phrase.categoryId === "none" ? "no category" : phrase.categoryName);
  if (phrase.from && phrase.to) parts.push(`${phrase.dateLabel} (${formatDayRange(phrase.from, phrase.to)})`);
  if (phrase.search) parts.push(`text “${phrase.search}”`);
  return parts.join(", ");
}
const ALL = "ALL";

const TYPE_FILTERS = [
  { value: ALL, label: "All types" },
  { value: "EXPENSE", label: "Expenses" },
  { value: "INCOME", label: "Income" },
  { value: "TRANSFER", label: "Transfers" },
];

const SOURCE_FILTERS = [
  { value: ALL, label: "All sources" },
  { value: "INGESTION", label: "From documents" },
  { value: "MANUAL", label: "Added by you" },
  { value: "AGENT", label: "By the assistant" },
];

interface Filters {
  search: string;
  type: TxnType | typeof ALL;
  source: TxnSource | typeof ALL;
  /** A category id, "none" or ALL. */
  category: string;
  from: string;
  to: string;
}

const NO_FILTERS: Filters = {
  search: "",
  type: ALL,
  source: ALL,
  category: ALL,
  from: "",
  to: "",
};

export function TransactionsLedger() {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [sheet, setSheet] = useState<{
    open: boolean;
    transaction: Transaction | null;
  }>({
    open: false,
    transaction: null,
  });
  const notify = useTransactionUndoToast();
  // ?new=1 (from the command menu) opens the sheet for a new transaction;
  // closing it drops the parameter.
  const router = useRouter();
  const params = useSearchParams();
  const wantsNew = params.get("new") === "1";
  // ?document=<id> (from Documents) shows what one document added.
  const documentId = params.get("document");
  const sourceDocument = useDocument(documentId);
  const sheetOpen = sheet.open || wantsNew;
  const sheetTransaction = wantsNew ? null : sheet.transaction;
  const onSheetOpenChange = (open: boolean) => {
    if (!open && wantsNew) router.replace("/dashboard/transactions", { scroll: false });
    setSheet((current) => ({ ...current, open }));
  };

  const search = useDebouncedValue(filters.search.trim(), 300);
  const query: TransactionQuery = {
    q: search || undefined,
    type: filters.type === ALL ? undefined : filters.type,
    source: filters.source === ALL ? undefined : filters.source,
    document: documentId ?? undefined,
    categoryId: filters.category === ALL ? undefined : filters.category,
    from: filters.from || undefined,
    to: filters.to || undefined,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
  };
  const transactions = useTransactions(query);
  const categories = useCategories(true);
  const allCategories = useMemo(() => categories.data ?? [], [categories.data]);
  const liveCategories = allCategories.filter((c) => !c.archivedAt);

  /** Any filter change starts again from page 1 with nothing selected. */
  function updateFilters(change: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...change }));
    setPagination((current) => ({ ...current, pageIndex: 0 }));
    setRowSelection({});
  }
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  // "groceries last month" + Enter fills in the filters below.
  const phrase = useMemo(
    () => (filters.search.trim() ? parseFilterPhrase(filters.search, allCategories, todayIso()) : null),
    [filters.search, allCategories],
  );
  const phraseReady = phrase !== null && phraseHasFilters(phrase);
  function applyPhrase() {
    if (!phrase || !phraseReady) return;
    updateFilters({
      search: phrase.search,
      ...(phrase.type && { type: phrase.type }),
      ...(phrase.categoryId && { category: phrase.categoryId }),
      ...(phrase.from && { from: phrase.from, to: phrase.to ?? "" }),
    });
  }

  const onPaginationChange = useCallback(
    (updater: Updater<PaginationState>) => {
      setPagination((current) =>
        typeof updater === "function" ? updater(current) : updater,
      );
    },
    [],
  );
  const onRowSelectionChange = useCallback(
    (updater: Updater<RowSelectionState>) => {
      setRowSelection((current) =>
        typeof updater === "function" ? updater(current) : updater,
      );
    },
    [],
  );

  const openSheet = useCallback(
    (transaction: Transaction | null) => setSheet({ open: true, transaction }),
    [],
  );

  const onDelete = useCallback(
    async (transaction: Transaction) => {
      try {
        const result = await transactionsApi.remove(transaction.id);
        notify("Transaction deleted", result.auditEventId);
        await transactions.refetch();
      } catch (error) {
        toast.add({
          type: "error",
          title: "Couldn't delete the transaction",
          description: errorMessage(error),
        });
      }
    },
    [notify, transactions],
  );

  const onCategorize = useCallback(
    async (transaction: Transaction, categoryId: string | null) => {
      try {
        const result = await transactionsApi.categorize(
          transaction.id,
          categoryId,
        );
        const name = result.transaction.category?.name;
        notify(
          name ? `Categorized as ${name}` : "Category cleared",
          result.auditEventId,
        );
        await transactions.refetch();
      } catch (error) {
        toast.add({
          type: "error",
          title: "Couldn't change the category",
          description: errorMessage(error),
        });
      }
    },
    [notify, transactions],
  );

  const selectedIds = Object.keys(rowSelection).filter(
    (id) => rowSelection[id],
  );
  // "These" in a message to the assistant means the selected rows.
  useAgentSelection(selectedIds);

  async function bulkCategorize(categoryId: string | null) {
    try {
      const result = await transactionsApi.bulkCategorize({
        filter: { ids: selectedIds },
        toCategoryId: categoryId,
      });
      const name = allCategories.find((c) => c.id === categoryId)?.name;
      const count = `${result.updated} transaction${result.updated === 1 ? "" : "s"}`;
      const title =
        result.updated === 0
          ? "Nothing to change"
          : name
            ? `Moved ${count} to ${name}`
            : `Cleared the category of ${count}`;
      const description =
        result.skipped > 0
          ? `${result.skipped} skipped: their type doesn't fit that category.`
          : undefined;
      notify(title, result.auditEventId, description);
      setRowSelection({});
      await transactions.refetch();
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't change the categories",
        description: errorMessage(error),
      });
    }
  }

  const data = transactions.data?.items ?? EMPTY;
  const total = transactions.data?.total ?? 0;
  const firstRow =
    total === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const lastRow = Math.min(
    total,
    (pagination.pageIndex + 1) * pagination.pageSize,
  );
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));
  const loaded = transactions.isSuccess;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Transactions
          </h1>
          <p className="mt-1 text-muted-foreground">
            Every expense, income and transfer in this workspace.
          </p>
        </div>
        <Button onClick={() => openSheet(null)}>
          <Plus data-icon="inline-start" />
          Add transaction
        </Button>
      </header>

      <div
        className="flex flex-wrap items-center gap-2"
        role="search"
        aria-label="Filter transactions"
      >
        <InputGroup className="w-full sm:w-72">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search transactions"
            aria-describedby="phrase-hint"
            placeholder="Search, or try “groceries last month”"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter" && phraseReady) {
                event.preventDefault();
                applyPhrase();
              }
            }}
          />
        </InputGroup>
        <Select
          value={filters.type}
          onValueChange={(value) =>
            updateFilters({ type: (value ?? ALL) as Filters["type"] })
          }
          items={TYPE_FILTERS}
        >
          <SelectTrigger aria-label="Type" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {TYPE_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.source}
          onValueChange={(value) =>
            updateFilters({ source: (value ?? ALL) as Filters["source"] })
          }
          items={SOURCE_FILTERS}
        >
          <SelectTrigger aria-label="Source" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {SOURCE_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <CategoryFilter
          value={filters.category}
          onValueChange={(category) => updateFilters({ category })}
          categories={allCategories}
        />
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            aria-label="From date"
            className="w-38"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(event) => updateFilters({ from: event.target.value })}
          />
          <span className="text-muted-foreground" aria-hidden>
            –
          </span>
          <Input
            type="date"
            aria-label="To date"
            className="w-38"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(event) => updateFilters({ to: event.target.value })}
          />
        </div>
        {documentId && (
          <Button
            variant="secondary"
            onClick={() => {
              router.replace("/dashboard/transactions", { scroll: false });
              setPagination((current) => ({ ...current, pageIndex: 0 }));
            }}
            aria-label="Show transactions from every source"
          >
            <FileText data-icon="inline-start" />
            <span className="max-w-48 truncate">
              From {sourceDocument.data?.fileName ?? "one document"}
            </span>
            <X data-icon="inline-end" />
          </Button>
        )}
        {filtered && (
          <Button variant="ghost" onClick={() => updateFilters(NO_FILTERS)}>
            <X data-icon="inline-start" />
            Clear filters
          </Button>
        )}
      </div>
      <p id="phrase-hint" aria-live="polite" className={phraseReady ? "-mt-3 text-sm text-muted-foreground" : "sr-only"}>
        {phraseReady && phrase ? (
          <>
            Press <Kbd>Enter</Kbd> to filter by {describePhrase(phrase)}.
          </>
        ) : (
          "Type words to search, or a phrase like “groceries last month” and press Enter to filter."
        )}
      </p>

      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Selected transactions"
          className="flex flex-wrap items-center gap-3 rounded-xl border bg-accent/60 px-3 py-2"
        >
          <span className="text-sm font-medium">
            {selectedIds.length} selected
          </span>
          <div className="w-56">
            <CategorySelect
              size="sm"
              aria-label="Move selected to category"
              value={undefined}
              onValueChange={(id) => void bulkCategorize(id)}
              categories={liveCategories}
              noneLabel="Uncategorized"
              placeholder="Move to category"
              grouped
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRowSelection({})}
            className="ml-auto"
          >
            Clear selection
          </Button>
        </div>
      )}

      {transactions.isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Transactions didn&apos;t load</EmptyTitle>
            <EmptyDescription>
              {errorMessage(transactions.error)}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => transactions.refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : loaded && total === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptText />
            </EmptyMedia>
            <EmptyTitle>
              {filtered ? "No transactions match" : "No transactions yet"}
            </EmptyTitle>
            <EmptyDescription>
              {filtered
                ? "Try a wider date range or another category."
                : "Add what you spend and earn, and Spendify keeps the totals."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {filtered ? (
              <Button
                variant="outline"
                onClick={() => updateFilters(NO_FILTERS)}
              >
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => openSheet(null)}>
                <Plus data-icon="inline-start" />
                Add transaction
              </Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <TransactionsTable
            data={data}
            rowCount={total}
            loading={!loaded}
            categories={allCategories}
            pagination={pagination}
            onPaginationChange={onPaginationChange}
            rowSelection={rowSelection}
            onRowSelectionChange={onRowSelectionChange}
            onEdit={openSheet}
            onDelete={onDelete}
            onCategorize={onCategorize}
          />
          {loaded && (
            <nav
              aria-label="Pages"
              className="flex items-center justify-between gap-4 text-sm"
            >
              <p className="text-muted-foreground tabular" aria-live="polite">
                {firstRow}–{lastRow} of {total}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground tabular">
                  Page {pagination.pageIndex + 1} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Previous page"
                  disabled={pagination.pageIndex === 0}
                  onClick={() =>
                    setPagination((p) => ({ ...p, pageIndex: p.pageIndex - 1 }))
                  }
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={pagination.pageIndex + 1 >= pageCount}
                  onClick={() =>
                    setPagination((p) => ({ ...p, pageIndex: p.pageIndex + 1 }))
                  }
                >
                  <ChevronRight />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      <TransactionSheet
        open={sheetOpen}
        onOpenChange={onSheetOpenChange}
        transaction={sheetTransaction}
        categories={allCategories}
      />
    </div>
  );
}

const EMPTY: Transaction[] = [];

/** All categories, uncategorized only, or one category. */
function CategoryFilter({
  value,
  onValueChange,
  categories,
}: {
  value: string;
  onValueChange: (value: string) => void;
  categories: Category[];
}) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const label = (current: string) =>
    current === ALL ? (
      "All categories"
    ) : current === "none" ? (
      <CategoryBadge category={null} />
    ) : (
      <CategoryBadge category={byId.get(current) ?? null} />
    );
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next ?? ALL)}>
      <SelectTrigger aria-label="Category" className="w-48">
        <SelectValue>{label}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-52">
        <SelectGroup>
          <SelectItem value={ALL}>All categories</SelectItem>
          <SelectItem value="none">
            <CategoryBadge category={null} />
          </SelectItem>
        </SelectGroup>
        {(["EXPENSE", "INCOME"] as const).map((kind) => (
          <SelectGroup key={kind}>
            <SelectLabel>
              {kind === "EXPENSE" ? "Expense" : "Income"}
            </SelectLabel>
            {categories
              .filter((category) => category.kind === kind)
              .map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  <CategoryBadge category={category} />
                  {category.archivedAt && (
                    <span className="text-xs text-muted-foreground">
                      Archived
                    </span>
                  )}
                </SelectItem>
              ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
