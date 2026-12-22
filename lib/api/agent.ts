import { api } from "@/lib/api/client";
import type {
  AgentThread,
  AgentThreadDetail,
  AgentThreadList,
  ApprovalInbox,
  ResumeInput,
  RunAccepted,
  RunInput,
} from "@/lib/contracts/agent";

const base = "/api/agent/threads";

/**
 * Chat threads. Starting a run only queues it (202): what it does arrives
 * on the thread's events (lib/agent/stream.ts followThread).
 */
export const agentApi = {
  create: () => api<AgentThread>(base, { method: "POST", json: {} }),
  list: () => api<AgentThreadList>(`${base}?limit=20`),
  detail: (id: string) => api<AgentThreadDetail>(`${base}/${id}`),
  cancel: (id: string) =>
    api<{ cancelled: boolean }>(`${base}/${id}/cancel`, { method: "POST" }),
  run: (id: string, input: RunInput) =>
    api<RunAccepted>(`${base}/${id}/runs`, { method: "POST", json: input }),
  resume: (id: string, input: ResumeInput) =>
    api<RunAccepted>(`${base}/${id}/resume`, { method: "POST", json: input }),
  retry: (id: string) =>
    api<RunAccepted>(`${base}/${id}/retry`, { method: "POST", json: {} }),
  /** Actions waiting for a decision across the user's chats. */
  approvals: () => api<ApprovalInbox>("/api/agent/approvals"),
};
