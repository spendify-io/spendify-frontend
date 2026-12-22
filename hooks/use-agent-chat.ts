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
import { followThread, type ThreadEvent } from "@/lib/agent/stream";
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
  approvals: ["agent-approvals"] as const,
};

export function useAgentThreads(enabled: boolean) {
  return useQuery({
    queryKey: agentKeys.threads,
    queryFn: agentApi.list,
    enabled,
  });
}

/** Actions waiting for a decision across the user's chats. */
export function useApprovalInbox() {
  return useQuery({
    queryKey: agentKeys.approvals,
    queryFn: agentApi.approvals,
    refetchInterval: 30_000,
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

/** How often a review checks how far its document has been read. */
const READ_POLL_MS = 1500;
/**
 * The server starts a review once its document is read. If the chat still
 * waits this long after that, the panel starts it itself.
 */
const REVIEW_START_GRACE_MS = 5000;

/**
 * One chat with the finance assistant. Runs happen on the server: this
 * queues them, and folds the thread's events into the transcript as they
 * arrive, in every tab that has the chat open. Closing the tab doesn't stop
 * a run; Stop does.
 */
export function useAgentChat(): AgentChat {
  const [state, dispatch] = useReducer(chatReducer, emptyChat);
  const stateRef = useRef(state);
  const loadToken = useRef(0);
  /** Events up to this id had happened when the chat was opened. */
  const seenBefore = useRef(BigInt(0));
  const queryClient = useQueryClient();
  const onToolDone = useToolEffects();

  useEffect(() => {
    stateRef.current = state;
  });

  /** A live event, not one replayed from before the chat was opened. */
  const onLiveEvent = useCallback(
    (event: SpendifyEvent) => {
      if (event.type === "tool.completed") onToolDone(event);
      if (event.type === "interrupt" || event.type === "approval.decided") {
        void queryClient.invalidateQueries({ queryKey: agentKeys.approvals });
      }
      if (event.type !== "run.completed" && event.type !== "error") return;
      void queryClient.invalidateQueries({ queryKey: agentKeys.threads });
      void queryClient.invalidateQueries({ queryKey: agentKeys.approvals });
      // A review may have finished its document: show where it ended up.
      const doc = stateRef.current.document;
      if (doc) {
        void ingestionApi
          .get(doc.id)
          .then((document) => dispatch({ type: "document", document }))
          .catch(() => undefined);
      }
    },
    [onToolDone, queryClient],
  );

  // Follow the open chat's events for as long as it's open.
  const { follow } = state;
  useEffect(() => {
    if (!follow) return;
    const ctrl = new AbortController();
    const onEvent = ({ id, event }: ThreadEvent) => {
      dispatch({ type: "event", event });
      if (BigInt(id) > seenBefore.current) onLiveEvent(event);
    };
    void followThread(follow.threadId, follow.after, onEvent, ctrl.signal, (error) =>
      dispatch({ type: "failed", error: chatError(error), idle: true }),
    );
    return () => ctrl.abort();
  }, [follow, onLiveEvent]);

  const openThread = useCallback(async (id: string) => {
    const token = ++loadToken.current;
    dispatch({ type: "loading" });
    try {
      const detail = await agentApi.detail(id);
      if (token !== loadToken.current) return;
      seenBefore.current = BigInt(detail.latest);
      dispatch({ type: "loaded", detail });
      writeStored(THREAD_KEY, id);
    } catch (error) {
      if (token !== loadToken.current) return;
      dispatch({ type: "reset" });
      if (error instanceof ApiError && error.status === 404) {
        writeStored(THREAD_KEY, null);
      } else {
        dispatch({ type: "failed", error: chatError(error), idle: true });
      }
    }
  }, []);

  const newChat = useCallback(() => {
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

  /** Queues a run; its events arrive through the subscription. */
  const start = useCallback(async (queue: () => Promise<unknown>) => {
    dispatch({ type: "start" });
    try {
      await queue();
      return true;
    } catch (error) {
      dispatch({ type: "failed", error: chatError(error), idle: true });
      return false;
    }
  }, []);

  const send = useCallback(
    async (text: string, pageContext: PageContext) => {
      if (stateRef.current.phase !== "idle") return false;
      // Shown at once under this id; the run's user.message takes it over.
      const clientId = crypto.randomUUID();
      dispatch({ type: "user", id: clientId, text });

      let threadId = stateRef.current.thread?.id;
      if (!threadId) {
        try {
          const thread = await agentApi.create();
          loadToken.current++;
          seenBefore.current = BigInt(0);
          dispatch({ type: "thread", thread });
          writeStored(THREAD_KEY, thread.id);
          threadId = thread.id;
        } catch (error) {
          dispatch({ type: "unsend", id: clientId });
          dispatch({ type: "failed", error: chatError(error), idle: true });
          return false;
        }
      }
      const id = threadId;
      const queued = await start(() =>
        agentApi.run(id, { message: text, pageContext, clientId }),
      );
      if (!queued) dispatch({ type: "unsend", id: clientId });
      return queued;
    },
    [start],
  );

  const decide = useCallback(
    async (decisions: { approvalId: string; decision: ApprovalDecision }[]) => {
      const id = stateRef.current.thread?.id;
      if (!id || stateRef.current.phase !== "idle") return;
      if (await start(() => agentApi.resume(id, { decisions }))) {
        void queryClient.invalidateQueries({ queryKey: agentKeys.approvals });
      }
    },
    [queryClient, start],
  );

  // A review whose document isn't read yet: show how far the reading got.
  // Once it's read the server starts the review; if that hasn't happened
  // after a moment, start it from here (once per document).
  const { thread, document: doc, phase } = state;
  const reviewWaiting =
    thread?.graph === "ingestion_review" && thread.status === "WAITING_INGESTION" && phase === "idle";
  const nudged = useRef<string | null>(null);
  useEffect(() => {
    if (!reviewWaiting || !thread || !doc) return;
    if (doc.status === "NEEDS_REVIEW") {
      const key = `${thread.id}:${doc.id}`;
      if (nudged.current === key) return;
      const timer = setTimeout(() => {
        nudged.current = key;
        // 409 means it started meanwhile: its events are on their way.
        void agentApi.resume(thread.id, { ingestionJobId: doc.id }).catch(() => undefined);
      }, REVIEW_START_GRACE_MS);
      return () => clearTimeout(timer);
    }
    if (doc.status !== "QUEUED" && doc.status !== "PROCESSING") return;
    nudged.current = null;
    const timer = setTimeout(() => {
      ingestionApi
        .get(doc.id)
        .then((document) => dispatch({ type: "document", document }))
        .catch(() => dispatch({ type: "document", document: { ...doc } }));
    }, READ_POLL_MS);
    return () => clearTimeout(timer);
  }, [reviewWaiting, thread, doc]);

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
    if (!id || stateRef.current.phase !== "idle") return;
    await start(() => agentApi.retry(id));
  }, [start]);

  /** Asks the server to stop the run; the stop arrives as the run's last event. */
  const stop = useCallback(async () => {
    const id = stateRef.current.thread?.id;
    if (!id) return;
    try {
      await agentApi.cancel(id);
    } catch (error) {
      dispatch({ type: "failed", error: chatError(error) });
    }
  }, []);

  return { state, send, decide, retry, stop, openThread, newChat, retryDocument };
}
