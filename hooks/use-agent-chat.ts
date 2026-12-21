"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { documentKeys } from "@/hooks/use-documents";
import {
  toastWithUndo,
  useRefreshCategories,
  useRefreshLedger,
  useTransactionUndoToast,
} from "@/hooks/use-ledger";
import {
  chatReducer,
  emptyChat,
  type ChatError,
  type ChatState,
} from "@/lib/agent/chat-state";
import { writeStored } from "@/lib/agent/stored-value";
import { signedMoney, transactionName } from "@/lib/agent/tool-labels";
import { agentApi } from "@/lib/api/agent";
import { ApiError } from "@/lib/api/client";
import { ingestionApi } from "@/lib/api/ingestion";
import { budgetsApi, categoriesApi } from "@/lib/api/ledger";
import type {
  ApprovalDecision,
  PageContext,
  SpendifyEvent,
} from "@/lib/contracts/agent";
import type { BudgetStatus } from "@/lib/contracts/budgets";
import type { Category } from "@/lib/contracts/categories";
import type {
  BulkCategorizeResult,
  TransactionWriteResult,
} from "@/lib/contracts/transactions";

export const THREAD_KEY = "spendify.agent.thread";

export const agentKeys = {
  threads: ["agent-threads"] as const,
};

export function useAgentThreads(enabled: boolean) {
  return useQuery({
    queryKey: agentKeys.threads,
    queryFn: agentApi.list,
    enabled,
  });
}

type ToolDone = Extract<SpendifyEvent, { type: "tool.completed" }>;

/**
 * What a finished write means for the rest of the app: refetch what it
 * changed, and offer Undo the same way a write made by hand does.
 */
function useToolEffects() {
  const refreshLedger = useRefreshLedger();
  const refreshCategories = useRefreshCategories();
  const transactionToast = useTransactionUndoToast();
  const queryClient = useQueryClient();

  return useCallback(
    (event: ToolDone) => {
      if (event.outcome.status !== "ok") return;
      const result = event.outcome.result;
      switch (event.name) {
        case "create_transaction":
        case "update_transaction":
        case "categorize_transaction":
        case "delete_transaction": {
          const { transaction, auditEventId } = result as TransactionWriteResult;
          const verb = {
            create_transaction: "Added",
            update_transaction: "Updated",
            categorize_transaction: "Categorized",
            delete_transaction: "Deleted",
          }[event.name];
          void refreshLedger();
          transactionToast(
            `${verb} ${transactionName(transaction)}`,
            auditEventId,
            event.name === "categorize_transaction"
              ? (transaction.category?.name ?? "Uncategorized")
              : signedMoney(transaction),
          );
          return;
        }
        case "bulk_categorize_transactions": {
          const { updated, auditEventId } = result as BulkCategorizeResult;
          void refreshLedger();
          transactionToast(
            `Moved ${updated} transaction${updated === 1 ? "" : "s"}`,
            auditEventId,
          );
          return;
        }
        case "create_category":
          void refreshCategories();
          return;
        case "archive_category": {
          const category = result as Category;
          void refreshCategories();
          toastWithUndo({
            title: `Archived ${category.name}`,
            undo: async () => {
              await categoriesApi.restore(category.id);
              await refreshCategories();
            },
            undoneTitle: `Restored ${category.name}`,
          });
          return;
        }
        case "create_budget": {
          const budget = result as BudgetStatus;
          void refreshLedger();
          toastWithUndo({
            title: `Created the ${budget.name} budget`,
            undo: async () => {
              await budgetsApi.remove(budget.id);
              await refreshLedger();
            },
            undoneTitle: "Budget removed",
          });
          return;
        }
        case "update_budget":
          void refreshLedger();
          return;
        case "post_ingested_transactions":
          // Undo lives on the document, in Documents and in the review.
          void refreshLedger();
          void queryClient.invalidateQueries({ queryKey: documentKeys.all });
          return;
      }
    },
    [queryClient, refreshLedger, refreshCategories, transactionToast],
  );
}

function chatError(error: unknown): ChatError {
  if (error instanceof ApiError) {
    return { code: `http_${error.status}`, message: error.message, retryable: false };
  }
  return {
    code: "network",
    message: "Lost the connection to Spendify.",
    retryable: false,
  };
}

const CUT_OFF: ChatError = {
  code: "cut_off",
  message: "The answer stopped early.",
  retryable: false,
};

type Opener = (signal: AbortSignal) => AsyncGenerator<SpendifyEvent>;

export interface AgentChat {
  state: ChatState;
  /** Sends a message; resolves false when the server didn't take it. */
  send: (text: string, pageContext: PageContext) => Promise<boolean>;
  decide: (
    decisions: { approvalId: string; decision: ApprovalDecision }[],
  ) => Promise<void>;
  retry: () => Promise<void>;
  stop: () => Promise<void>;
  openThread: (id: string) => Promise<void>;
  newChat: () => void;
  /** Sends a failed document for reading again, from its review. */
  retryDocument: () => Promise<void>;
}

/** How often a review checks whether its document has been read. */
const READ_POLL_MS = 1500;

/**
 * One chat with the finance assistant: its transcript, folded from the
 * run's server-sent events, and the actions that start runs.
 */
export function useAgentChat(): AgentChat {
  const [state, dispatch] = useReducer(chatReducer, emptyChat);
  const stateRef = useRef(state);
  const controller = useRef<AbortController | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadToken = useRef(0);
  const queryClient = useQueryClient();
  const onToolDone = useToolEffects();

  useEffect(() => {
    stateRef.current = state;
  });

  const runStream = useCallback(
    async (open: Opener): Promise<boolean> => {
      const ctrl = new AbortController();
      controller.current = ctrl;
      dispatch({ type: "start" });
      let started = false;
      let ended = false;
      try {
        for await (const event of open(ctrl.signal)) {
          if (event.type === "run.started") started = true;
          if (event.type === "run.completed" || event.type === "error") ended = true;
          dispatch({ type: "event", event });
          if (event.type === "tool.completed") onToolDone(event);
        }
        if (started && !ended) dispatch({ type: "failed", error: CUT_OFF });
      } catch (error) {
        if (ctrl.signal.aborted) dispatch({ type: "stopped" });
        else dispatch({ type: "failed", error: chatError(error) });
      } finally {
        clearTimeout(stopTimer.current);
        if (controller.current === ctrl) controller.current = null;
        dispatch({ type: "settled" });
        void queryClient.invalidateQueries({ queryKey: agentKeys.threads });
        // A review may have finished its document: show where it ended up.
        const doc = stateRef.current.document;
        if (doc) {
          void ingestionApi
            .get(doc.id)
            .then((document) => dispatch({ type: "document", document }))
            .catch(() => undefined);
        }
      }
      return started;
    },
    [onToolDone, queryClient],
  );

  const openThread = useCallback(async (id: string) => {
    if (controller.current) return;
    const token = ++loadToken.current;
    dispatch({ type: "loading" });
    try {
      const detail = await agentApi.detail(id);
      if (token !== loadToken.current) return;
      dispatch({ type: "loaded", detail });
      writeStored(THREAD_KEY, id);
    } catch (error) {
      if (token !== loadToken.current) return;
      dispatch({ type: "reset" });
      if (error instanceof ApiError && error.status === 404) {
        writeStored(THREAD_KEY, null);
      } else {
        dispatch({ type: "failed", error: chatError(error) });
      }
    }
  }, []);

  const newChat = useCallback(() => {
    if (controller.current) return;
    loadToken.current++;
    dispatch({ type: "reset" });
    writeStored(THREAD_KEY, null);
  }, []);

  // Reopen the chat from the last visit.
  useEffect(() => {
    let id: string | null = null;
    try {
      id = window.localStorage.getItem(THREAD_KEY);
    } catch {
      id = null;
    }
    if (id) void openThread(id);
  }, [openThread]);

  const send = useCallback(
    async (text: string, pageContext: PageContext) => {
      if (controller.current) return false;
      const localId = `local-${crypto.randomUUID()}`;
      dispatch({ type: "user", id: localId, text });

      let threadId = stateRef.current.thread?.id;
      if (!threadId) {
        try {
          const thread = await agentApi.create();
          loadToken.current++;
          dispatch({ type: "thread", thread });
          writeStored(THREAD_KEY, thread.id);
          threadId = thread.id;
        } catch (error) {
          dispatch({ type: "unsend", id: localId });
          dispatch({ type: "failed", error: chatError(error) });
          return false;
        }
      }
      const id = threadId;
      const started = await runStream((signal) =>
        agentApi.run(id, { message: text, pageContext }, signal),
      );
      if (!started) dispatch({ type: "unsend", id: localId });
      return started;
    },
    [runStream],
  );

  const decide = useCallback(
    async (decisions: { approvalId: string; decision: ApprovalDecision }[]) => {
      const id = stateRef.current.thread?.id;
      if (!id || controller.current) return;
      await runStream((signal) => agentApi.resume(id, { decisions }, signal));
    },
    [runStream],
  );

  // A review whose document isn't read yet: check on it, and carry on with
  // the review once it is. At most one automatic resume per document state,
  // so a review that keeps answering "waiting" can't loop.
  const { thread, document: doc, phase } = state;
  const reviewWaiting =
    thread?.graph === "ingestion_review" && thread.status === "WAITING_INGESTION" && phase === "idle";
  const resumed = useRef<string | null>(null);
  useEffect(() => {
    if (!reviewWaiting || !thread || !doc) return;
    if (doc.status === "NEEDS_REVIEW") {
      const key = `${thread.id}:${doc.id}`;
      if (resumed.current === key) return;
      resumed.current = key;
      void runStream((signal) =>
        agentApi.resume(thread.id, { ingestionJobId: doc.id }, signal),
      );
      return;
    }
    if (doc.status !== "QUEUED" && doc.status !== "PROCESSING") return;
    resumed.current = null;
    const timer = setTimeout(() => {
      ingestionApi
        .get(doc.id)
        .then((document) => dispatch({ type: "document", document }))
        .catch(() => dispatch({ type: "document", document: { ...doc } }));
    }, READ_POLL_MS);
    return () => clearTimeout(timer);
  }, [reviewWaiting, thread, doc, runStream]);

  const retryDocument = useCallback(async () => {
    const current = stateRef.current.document;
    if (!current) return;
    try {
      const document = await ingestionApi.retry(current.id);
      dispatch({ type: "document", document });
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
    } catch (error) {
      dispatch({ type: "failed", error: chatError(error) });
    }
  }, [queryClient]);

  const retry = useCallback(async () => {
    const id = stateRef.current.thread?.id;
    if (!id || controller.current) return;
    await runStream((signal) => agentApi.retry(id, signal));
  }, [runStream]);

  const stop = useCallback(async () => {
    const ctrl = controller.current;
    const id = stateRef.current.thread?.id;
    if (!ctrl) return;
    // Ask the server to stop, so it records the stop and closes the stream
    // itself; cut the stream here if that doesn't happen soon.
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => ctrl.abort(), 3000);
    try {
      const { cancelled } = id ? await agentApi.cancel(id) : { cancelled: false };
      if (!cancelled) ctrl.abort();
    } catch {
      ctrl.abort();
    }
  }, []);

  // Leaving the app ends any run in progress.
  useEffect(() => () => controller.current?.abort(), []);

  return { state, send, decide, retry, stop, openThread, newChat, retryDocument };
}
