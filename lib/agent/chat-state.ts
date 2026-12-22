import type {
  AgentThread,
  AgentThreadDetail,
  Approval,
  SpendifyEvent,
  ToolOutcome,
  TranscriptItem,
} from "@/lib/contracts/agent";
import type { IngestionJob } from "@/lib/contracts/ingestion";

export interface ChatError {
  code: string;
  message: string;
  /** The run can be picked up again from where it failed. */
  retryable: boolean;
}

export interface ChatState {
  /** The thread on screen; null for a new chat that has no thread yet. */
  thread: AgentThread | null;
  items: TranscriptItem[];
  approvals: Approval[];
  /** loading: fetching a saved chat. streaming: a run is queued or in progress. */
  phase: "idle" | "loading" | "streaming";
  error: ChatError | null;
  /** The assistant message receiving deltas, until it completes. */
  draftId: string | null;
  /** For a document review: the document, as last fetched. */
  document: IngestionJob | null;
  /**
   * Where to follow the thread's events from: set when a chat is opened or
   * created, so the subscription restarts only then.
   */
  follow: { threadId: string; after: string } | null;
}

export const emptyChat: ChatState = {
  thread: null,
  items: [],
  approvals: [],
  phase: "idle",
  error: null,
  draftId: null,
  document: null,
  follow: null,
};

export type ChatAction =
  | { type: "reset" }
  | { type: "loading" }
  | { type: "loaded"; detail: AgentThreadDetail }
  | { type: "thread"; thread: AgentThread }
  | { type: "document"; document: IngestionJob }
  | { type: "user"; id: string; text: string }
  | { type: "unsend"; id: string }
  | { type: "start" }
  | { type: "event"; event: SpendifyEvent }
  /** `idle`: what failed was starting a run, so none is in progress. */
  | { type: "failed"; error: ChatError; idle?: boolean };

const CANCELLED: ToolOutcome = { status: "cancelled" };

function upsertApproval(list: Approval[], approval: Approval): Approval[] {
  const index = list.findIndex((a) => a.id === approval.id);
  if (index === -1) return [...list, approval];
  return list.map((a, i) => (i === index ? approval : a));
}

function setOutcome(
  items: TranscriptItem[],
  toolCallId: string,
  outcome: ToolOutcome,
): TranscriptItem[] {
  return items.map((item) =>
    item.kind === "tool" && item.toolCallId === toolCallId
      ? { ...item, outcome }
      : item,
  );
}

/** Tool calls still running are marked cancelled; ones awaiting approval stay. */
function cancelRunning(state: ChatState): TranscriptItem[] {
  const waiting = new Set(
    state.approvals
      .filter((a) => a.status === "PENDING")
      .map((a) => a.toolCallId),
  );
  return state.items.map((item) =>
    item.kind === "tool" && !item.outcome && !waiting.has(item.toolCallId)
      ? { ...item, outcome: CANCELLED }
      : item,
  );
}

function applyEvent(state: ChatState, event: SpendifyEvent): ChatState {
  switch (event.type) {
    case "run.started":
      return {
        ...state,
        phase: "streaming",
        error: null,
        thread: state.thread && { ...state.thread, status: "RUNNING" },
      };
    case "user.message": {
      // The tab that sent it shows it already, under its clientId.
      if (state.items.some((item) => item.kind === "user" && item.id === event.id)) {
        return state;
      }
      const sent = state.items.findIndex(
        (item) => item.kind === "user" && item.id === event.clientId,
      );
      const item: TranscriptItem = { kind: "user", id: event.id, text: event.text };
      return {
        ...state,
        items:
          event.clientId && sent !== -1
            ? state.items.map((existing, i) => (i === sent ? item : existing))
            : [...state.items, item],
      };
    }
    case "reasoning.delta": {
      const id = `reasoning-${event.messageId}`;
      const index = state.items.findIndex(
        (item) => item.kind === "reasoning" && item.id === id,
      );
      if (index === -1) {
        return {
          ...state,
          items: [...state.items, { kind: "reasoning", id, text: event.text }],
        };
      }
      return {
        ...state,
        items: state.items.map((item, i) =>
          i === index && item.kind === "reasoning"
            ? { ...item, text: item.text + event.text }
            : item,
        ),
      };
    }
    case "message.delta": {
      const index = state.items.findIndex(
        (item) => item.kind === "assistant" && item.id === event.messageId,
      );
      if (index === -1) {
        return {
          ...state,
          draftId: event.messageId,
          items: [
            ...state.items,
            { kind: "assistant", id: event.messageId, text: event.text },
          ],
        };
      }
      return {
        ...state,
        items: state.items.map((item, i) =>
          i === index && item.kind === "assistant"
            ? { ...item, text: item.text + event.text }
            : item,
        ),
      };
    }
    case "message.completed": {
      // Prefer the message's own id; fall back to the open draft, whose
      // id may differ when the provider renames a streamed message.
      const id = state.items.some(
        (item) => item.kind === "assistant" && item.id === event.messageId,
      )
        ? event.messageId
        : state.draftId;
      const items: TranscriptItem[] = id
        ? state.items.map((item) =>
            item.kind === "assistant" && item.id === id
              ? { kind: "assistant", id: event.messageId, text: event.text }
              : item,
          )
        : [
            ...state.items,
            { kind: "assistant", id: event.messageId, text: event.text },
          ];
      return { ...state, items, draftId: null };
    }
    case "tool.started":
      if (
        state.items.some(
          (item) => item.kind === "tool" && item.toolCallId === event.toolCallId,
        )
      ) {
        return state;
      }
      return {
        ...state,
        draftId: null,
        items: [
          ...state.items,
          {
            kind: "tool",
            toolCallId: event.toolCallId,
            name: event.name,
            args: event.args,
            outcome: null,
          },
        ],
      };
    case "tool.completed":
      return {
        ...state,
        items: setOutcome(state.items, event.toolCallId, event.outcome),
      };
    case "ui":
      if (state.items.some((item) => item.kind === "ui" && item.id === event.id)) {
        return state;
      }
      return {
        ...state,
        items: [
          ...state.items,
          {
            kind: "ui",
            id: event.id,
            toolCallId: event.toolCallId,
            block: event.block,
          },
        ],
      };
    case "interrupt":
    case "approval.decided":
      return { ...state, approvals: upsertApproval(state.approvals, event.approval) };
    case "thread.updated":
      return { ...state, thread: event.thread };
    case "waiting":
      return {
        ...state,
        thread: state.thread && { ...state.thread, status: "WAITING_INGESTION" },
      };
    case "run.completed": {
      const waitingFor =
        state.thread?.status === "WAITING_INGESTION" &&
        !state.approvals.some((a) => a.status === "PENDING")
          ? ("WAITING_INGESTION" as const)
          : ("WAITING_APPROVAL" as const);
      const status = event.status === "waiting" ? waitingFor : ("IDLE" as const);
      return {
        ...state,
        phase: "idle",
        items: event.status === "cancelled" ? cancelRunning(state) : state.items,
        thread: state.thread && { ...state.thread, status },
        draftId: null,
      };
    }
    case "error":
      return {
        ...state,
        phase: "idle",
        error: {
          code: event.code,
          message: event.message,
          retryable: event.retryable,
        },
        thread: state.thread && { ...state.thread, status: "ERROR" },
        draftId: null,
      };
  }
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "reset":
      return emptyChat;
    case "loading":
      return { ...emptyChat, phase: "loading" };
    case "loaded":
      // A run in progress: the transcript is from before it, and its events
      // from `cursor` on rebuild the rest.
      return {
        ...emptyChat,
        phase: action.detail.run ? "streaming" : "idle",
        thread: action.detail.thread,
        items: action.detail.items,
        approvals: action.detail.approvals,
        document: action.detail.document,
        follow: { threadId: action.detail.thread.id, after: action.detail.cursor },
      };
    case "thread":
      return {
        ...state,
        thread: action.thread,
        follow: { threadId: action.thread.id, after: "0" },
      };
    case "document":
      return state.document?.id === action.document.id
        ? { ...state, document: action.document }
        : state;
    case "user":
      return {
        ...state,
        error: null,
        items: [...state.items, { kind: "user", id: action.id, text: action.text }],
      };
    case "unsend":
      return {
        ...state,
        items: state.items.filter(
          (item) => !(item.kind === "user" && item.id === action.id),
        ),
      };
    case "start":
      return { ...state, phase: "streaming", error: null };
    case "event":
      return applyEvent(state, action.event);
    case "failed":
      return {
        ...state,
        error: action.error,
        draftId: null,
        phase: action.idle ? "idle" : state.phase,
      };
  }
}

/** The chat reviews an uploaded document rather than talking with the assistant. */
export function isReview(state: ChatState): boolean {
  return state.thread?.graph === "ingestion_review";
}

/** Approvals still waiting for a decision, oldest first. */
export function pendingApprovals(state: ChatState): Approval[] {
  return state.approvals.filter((a) => a.status === "PENDING");
}
