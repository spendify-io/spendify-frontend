"use client";

import {
  createColumnHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowSelectionState,
  type Updater,
} from "@tanstack/react-table";
import { cn } from "cn";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Category } from "@/lib/contracts/categories";
import type { Transaction } from "@/lib/contracts/transactions";
import { formatDay, formatMoney } from "@/lib/format";
import { CategorySelect } from "./category-select";
import { categoriesFor } from "./transaction-sheet";

const features = tableFeatures({ rowSelectionFeature, rowPaginationFeature });
const helper = createColumnHelper<typeof features, Transaction>();

/** Signed amount: money out as "−$42.50", money in as "+$900.00". */
export function SignedAmount({ transaction }: { transaction: Transaction }) {
  const amount = formatMoney(transaction.amount, transaction.currency);
  if (transaction.type === "EXPENSE") return <span>−{amount}</span>;
  if (transaction.type === "INCOME") {
    return (
      <span className="text-emerald-700 dark:text-emerald-400">+{amount}</span>
    );
  }
  return <span className="text-muted-foreground">{amount}</span>;
}

interface TransactionsTableProps {
  data: Transaction[];
  rowCount: number;
  loading: boolean;
  categories: Category[];
  pagination: PaginationState;
  onPaginationChange: (updater: Updater<PaginationState>) => void;
  rowSelection: RowSelectionState;
  onRowSelectionChange: (updater: Updater<RowSelectionState>) => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  onCategorize: (transaction: Transaction, categoryId: string | null) => void;
}

export function TransactionsTable({
  data,
  rowCount,
  loading,
  categories,
  pagination,
  onPaginationChange,
  rowSelection,
  onRowSelectionChange,
  onEdit,
  onDelete,
  onCategorize,
}: TransactionsTableProps) {
  const live = useMemo(
    () => categories.filter((c) => !c.archivedAt),
    [categories],
  );

  const columns = useMemo(
    () =>
      helper.columns([
        helper.display({
          id: "select",
          header: ({ table }) => (
            <Checkbox
              aria-label="Select every transaction on this page"
              checked={table.getIsAllPageRowsSelected()}
              indeterminate={
                table.getIsSomePageRowsSelected() &&
                !table.getIsAllPageRowsSelected()
              }
              onCheckedChange={(checked) =>
                table.toggleAllPageRowsSelected(checked)
              }
            />
          ),
          cell: ({ row }) => (
            <Checkbox
              aria-label={`Select ${row.original.merchant ?? "transaction"} on ${formatDay(row.original.occurredOn)}`}
              checked={row.getIsSelected()}
              onCheckedChange={(checked) => row.toggleSelected(checked)}
            />
          ),
        }),
        helper.accessor("occurredOn", {
          header: "Date",
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap text-muted-foreground tabular">
              {formatDay(getValue())}
            </span>
          ),
        }),
        helper.accessor("merchant", {
          header: "Details",
          cell: ({ row }) => {
            const { merchant, description } = row.original;
            return (
              <div className="min-w-40 max-w-80">
                <p
                  className={cn(
                    "truncate font-medium",
                    !merchant && "text-muted-foreground",
                  )}
                >
                  {merchant ?? description ?? "No details"}
                </p>
                {merchant && description && (
                  <p className="truncate text-sm text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
            );
          },
        }),
        helper.accessor("categoryId", {
          header: "Category",
          cell: ({ row }) => {
            const transaction = row.original;
            const options = categoriesFor(transaction.type, live);
            // Keep an archived category visible on the rows that have it.
            const current = transaction.category;
            const shown =
              current && !options.some((c) => c.id === current.id)
                ? [current, ...options]
                : options;
            return (
              <CategorySelect
                size="sm"
                className="w-48 border-transparent bg-transparent shadow-none hover:border-input dark:bg-transparent"
                aria-label={`Category for ${transaction.merchant ?? "this transaction"}`}
                value={transaction.categoryId}
                onValueChange={(categoryId) => {
                  if (categoryId !== transaction.categoryId)
                    onCategorize(transaction, categoryId);
                }}
                categories={shown}
                noneLabel="Uncategorized"
                grouped={transaction.type === "TRANSFER"}
              />
            );
          },
        }),
        helper.accessor("amount", {
          header: () => <span className="block text-right">Amount</span>,
          cell: ({ row }) => (
            <span className="block text-right font-medium whitespace-nowrap tabular">
              <SignedAmount transaction={row.original} />
            </span>
          ),
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Actions</span>,
          cell: ({ row }) => (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${row.original.merchant ?? "transaction"}`}
                  />
                }
              >
                <EllipsisVertical />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => onEdit(row.original)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onDelete(row.original)}
                >
                  <Trash2 />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ),
        }),
      ]),
    [live, onCategorize, onDelete, onEdit],
  );

  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => row.id,
    rowCount,
    manualPagination: true,
    state: { pagination, rowSelection },
    onPaginationChange,
    onRowSelectionChange,
  });

  const columnCount = columns.length;

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-transparent">
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    header.column.id === "select" && "w-10",
                    header.column.id === "actions" && "w-12",
                  )}
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading && data.length === 0
            ? Array.from({ length: 6 }, (_, index) => (
                <TableRow key={index} className="hover:bg-transparent">
                  {Array.from({ length: columnCount }, (_, cell) => (
                    <TableCell key={cell} className="h-12">
                      <Skeleton className="h-4 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} className="h-12">
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
