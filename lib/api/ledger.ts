import type { z } from "zod";
import { api } from "@/lib/api/client";
import type {
  BudgetDeleteResult,
  BudgetStatus,
  CreateBudgetInput,
  UpdateBudgetInput,
} from "@/lib/contracts/budgets";
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/lib/contracts/categories";
import type {
  BulkCategorizeInput,
  BulkCategorizeResult,
  CreateTransactionInput,
  ListTransactionsQuery,
  TransactionList,
  TransactionWriteResult,
  UndoResult,
  UpdateTransactionInput,
} from "@/lib/contracts/transactions";

type Params = Record<string, string | number | boolean | null | undefined>;

/** `?a=1&b=2` from the defined values, or "" when there are none. */
function qs(params: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "")
      search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export type TransactionQuery = Partial<ListTransactionsQuery>;

export const categoriesApi = {
  list: (includeArchived = false) =>
    api<Category[]>(
      `/api/categories${qs({ includeArchived: includeArchived || undefined })}`,
    ),
  create: (input: z.input<typeof CreateCategoryInput>) =>
    api<Category>("/api/categories", { method: "POST", json: input }),
  update: (id: string, input: z.input<typeof UpdateCategoryInput>) =>
    api<Category>(`/api/categories/${id}`, { method: "PATCH", json: input }),
  archive: (id: string) =>
    api<Category>(`/api/categories/${id}/archive`, { method: "POST" }),
  restore: (id: string) =>
    api<Category>(`/api/categories/${id}/restore`, { method: "POST" }),
};

export const transactionsApi = {
  list: (query: TransactionQuery) =>
    api<TransactionList>(`/api/transactions${qs(query)}`),
  /** The key makes a retried submit return the first result. */
  create: (
    input: z.input<typeof CreateTransactionInput>,
    idempotencyKey: string,
  ) =>
    api<TransactionWriteResult>("/api/transactions", {
      method: "POST",
      json: input,
      headers: { "idempotency-key": idempotencyKey },
    }),
  update: (id: string, input: z.input<typeof UpdateTransactionInput>) =>
    api<TransactionWriteResult>(`/api/transactions/${id}`, {
      method: "PATCH",
      json: input,
    }),
  categorize: (id: string, categoryId: string | null) =>
    api<TransactionWriteResult>(`/api/transactions/${id}/category`, {
      method: "PUT",
      json: { categoryId },
    }),
  bulkCategorize: (input: z.input<typeof BulkCategorizeInput>) =>
    api<BulkCategorizeResult>("/api/transactions/categorize", {
      method: "POST",
      json: input,
    }),
  remove: (id: string) =>
    api<TransactionWriteResult>(`/api/transactions/${id}`, {
      method: "DELETE",
    }),
  undo: (auditEventId: string) =>
    api<UndoResult>("/api/transactions/undo", {
      method: "POST",
      json: { auditEventId },
    }),
};

export const budgetsApi = {
  list: () => api<BudgetStatus[]>("/api/budgets"),
  create: (input: z.input<typeof CreateBudgetInput>) =>
    api<BudgetStatus>("/api/budgets", { method: "POST", json: input }),
  update: (id: string, input: z.input<typeof UpdateBudgetInput>) =>
    api<BudgetStatus>(`/api/budgets/${id}`, { method: "PATCH", json: input }),
  remove: (id: string) =>
    api<BudgetDeleteResult>(`/api/budgets/${id}`, { method: "DELETE" }),
  restore: (id: string) =>
    api<BudgetStatus>(`/api/budgets/${id}/restore`, { method: "POST" }),
};
