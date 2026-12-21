"use client";

import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "@/components/ui/toast";
import {
  budgetsApi,
  categoriesApi,
  transactionsApi,
  type TransactionQuery,
} from "@/lib/api/ledger";
import { errorMessage } from "@/lib/form-errors";

export const ledgerKeys = {
  categories: (includeArchived: boolean) =>
    ["categories", { includeArchived }] as const,
  transactions: (query: TransactionQuery) => ["transactions", query] as const,
  budgets: ["budgets"] as const,
};

export function useCategories(includeArchived = false) {
  return useQuery({
    queryKey: ledgerKeys.categories(includeArchived),
    queryFn: () => categoriesApi.list(includeArchived),
  });
}

export function useTransactions(query: TransactionQuery) {
  return useQuery({
    queryKey: ledgerKeys.transactions(query),
    queryFn: () => transactionsApi.list(query),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}

export function useBudgets() {
  return useQuery({ queryKey: ledgerKeys.budgets, queryFn: budgetsApi.list });
}

/** Refetches what a ledger write can change: transactions, budgets and reports. */
export function useRefreshLedger() {
  const client = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["transactions"] }),
        client.invalidateQueries({ queryKey: ["budgets"] }),
        client.invalidateQueries({ queryKey: ["analytics"] }),
      ]),
    [client],
  );
}

export function useRefreshCategories() {
  const client = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["categories"] }),
        client.invalidateQueries({ queryKey: ["transactions"] }),
        client.invalidateQueries({ queryKey: ["budgets"] }),
      ]),
    [client],
  );
}

interface UndoToast {
  title: string;
  description?: string;
  /** Reverses the change; resolves when it is done. */
  undo: () => Promise<unknown>;
  /** Shown after a successful undo. */
  undoneTitle?: string;
}

/** A success toast with an Undo button that runs `undo` once. */
export function toastWithUndo({
  title,
  description,
  undo,
  undoneTitle = "Undone",
}: UndoToast) {
  let id = "";
  let used = false;
  id = toast.add({
    type: "success",
    title,
    description,
    timeout: 8000,
    actionProps: {
      children: "Undo",
      onClick: async () => {
        if (used) return;
        used = true;
        toast.close(id);
        try {
          await undo();
          toast.add({ type: "success", title: undoneTitle });
        } catch (error) {
          toast.add({
            type: "error",
            title: "Couldn't undo",
            description: errorMessage(error),
          });
        }
      },
    },
  });
}

/** Toast for a transaction write, whose Undo uses the write's audit event. */
export function useTransactionUndoToast() {
  const refresh = useRefreshLedger();
  return useCallback(
    (title: string, auditEventId: string | null, description?: string) => {
      if (!auditEventId) {
        toast.add({ type: "info", title, description });
        return;
      }
      toastWithUndo({
        title,
        description,
        undo: async () => {
          await transactionsApi.undo(auditEventId);
          await refresh();
        },
      });
    },
    [refresh],
  );
}
