import type { ToolOutcome } from "@/lib/contracts/agent";
import type { Transaction } from "@/lib/contracts/transactions";
import { formatDay, formatDayRange, formatMoney } from "@/lib/format";

interface Verbs {
  running: string;
  done: string;
  /** Completes "Couldn't …". */
  failed: string;
}

const VERBS: Record<string, Verbs> = {
  search_transactions: { running: "Searching transactions", done: "Searched transactions", failed: "search transactions" },
  get_spending_summary: { running: "Adding up spending", done: "Added up spending", failed: "add up spending" },
  list_categories: { running: "Looking up categories", done: "Looked up categories", failed: "look up categories" },
  get_budget_status: { running: "Checking budgets", done: "Checked budgets", failed: "check budgets" },
  create_transaction: { running: "Adding a transaction", done: "Added", failed: "add the transaction" },
  update_transaction: { running: "Updating a transaction", done: "Updated", failed: "update the transaction" },
  categorize_transaction: { running: "Categorizing a transaction", done: "Categorized", failed: "categorize the transaction" },
  bulk_categorize_transactions: { running: "Recategorizing transactions", done: "Recategorized", failed: "recategorize the transactions" },
  delete_transaction: { running: "Deleting a transaction", done: "Deleted", failed: "delete the transaction" },
  create_category: { running: "Creating a category", done: "Created the category", failed: "create the category" },
  archive_category: { running: "Archiving a category", done: "Archived the category", failed: "archive the category" },
  create_budget: { running: "Creating a budget", done: "Created the budget", failed: "create the budget" },
  update_budget: { running: "Changing a budget", done: "Changed the budget", failed: "change the budget" },
  post_ingested_transactions: { running: "Importing the document", done: "Imported the document", failed: "import the document" },
};

const fallback = (name: string): Verbs => {
  const words = name.replace(/_/g, " ");
  return { running: `Running ${words}`, done: `Ran ${words}`, failed: words };
};

export function verbsFor(name: string): Verbs {
  return VERBS[name] ?? fallback(name);
}

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null;

/** "Trader Joe's", or the description when there is no merchant. */
export function transactionName(txn: Pick<Transaction, "merchant" | "description">): string {
  return txn.merchant || txn.description || "a transaction";
}

/** −$42.50 for money out, +$900.00 for money in. */
export function signedMoney(txn: Pick<Transaction, "type" | "amount" | "currency">): string {
  const money = formatMoney(txn.amount, txn.currency);
  if (txn.type === "EXPENSE") return `−${money}`;
  if (txn.type === "INCOME") return `+${money}`;
  return money;
}

function transactionOf(result: unknown): Transaction | null {
  if (!isObj(result)) return null;
  const txn = result.transaction ?? result;
  return isObj(txn) && typeof txn.amount === "string" ? (txn as unknown as Transaction) : null;
}

/** What a finished call did, in a few words, from its result. */
function detailOf(name: string, result: unknown): string | null {
  const txn = transactionOf(result);
  switch (name) {
    case "search_transactions":
      return isObj(result) && typeof result.total === "number"
        ? `${result.total} found`
        : null;
    case "get_spending_summary": {
      if (!isObj(result) || !Array.isArray(result.totals)) return null;
      const totals = (result.totals as Obj[]).map((t) => formatMoney(String(t.total), String(t.currency)));
      const range = formatDayRange(String(result.from), String(result.to));
      return [totals.join(" + ") || "Nothing spent", range].join(" · ");
    }
    case "get_budget_status":
      return Array.isArray(result) ? `${result.length} budget${result.length === 1 ? "" : "s"}` : null;
    case "create_transaction":
    case "update_transaction":
    case "delete_transaction":
      return txn ? `${transactionName(txn)} · ${signedMoney(txn)} · ${formatDay(txn.occurredOn)}` : null;
    case "categorize_transaction":
      return txn ? `${transactionName(txn)} → ${txn.category?.name ?? "Uncategorized"}` : null;
    case "bulk_categorize_transactions": {
      if (!isObj(result)) return null;
      const skipped = Number(result.skipped) || 0;
      return `${Number(result.updated) || 0} moved${skipped ? `, ${skipped} skipped` : ""}`;
    }
    case "create_category":
    case "archive_category":
    case "create_budget":
    case "update_budget":
      return isObj(result) && typeof result.name === "string" ? result.name : null;
    case "post_ingested_transactions": {
      if (!isObj(result)) return null;
      const parts = [
        [Number(result.added) || 0, "added"],
        [Number(result.attached) || 0, "attached"],
        [Number(result.skipped) || 0, "already there"],
      ] as const;
      return parts.filter(([count]) => count > 0).map(([count, what]) => `${count} ${what}`).join(" · ") || "Nothing added";
    }
    default:
      return null;
  }
}

export interface ToolLabel {
  title: string;
  detail: string | null;
  status: "running" | "pending" | "ok" | "error" | "rejected" | "cancelled";
}

/** The one-line summary of a tool call in the chat transcript. */
export function toolLabel(name: string, outcome: ToolOutcome | null, waiting: boolean): ToolLabel {
  const verbs = verbsFor(name);
  if (!outcome) {
    return waiting
      ? { title: `Waiting for your approval to ${verbs.failed}`, detail: null, status: "pending" }
      : { title: verbs.running, detail: null, status: "running" };
  }
  switch (outcome.status) {
    case "ok":
      return { title: verbs.done, detail: detailOf(name, outcome.result), status: "ok" };
    case "rejected":
      return { title: `You declined to ${verbs.failed}`, detail: outcome.reason, status: "rejected" };
    case "cancelled":
      return { title: `Stopped before it could ${verbs.failed}`, detail: null, status: "cancelled" };
    case "error":
      return { title: `Couldn't ${verbs.failed}`, detail: outcome.message, status: "error" };
  }
}
