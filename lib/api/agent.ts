import { streamEvents } from "@/lib/agent/stream";
import { api } from "@/lib/api/client";
import type {
  AgentThread,
  AgentThreadDetail,
  AgentThreadList,
  ResumeInput,
  RunInput,
} from "@/lib/contracts/agent";

const base = "/api/agent/threads";

export const agentApi = {
  create: () => api<AgentThread>(base, { method: "POST", json: {} }),
  list: () => api<AgentThreadList>(`${base}?limit=20`),
  detail: (id: string) => api<AgentThreadDetail>(`${base}/${id}`),
  cancel: (id: string) =>
    api<{ cancelled: boolean }>(`${base}/${id}/cancel`, { method: "POST" }),
  run: (id: string, input: RunInput, signal?: AbortSignal) =>
    streamEvents(`${base}/${id}/runs`, input, signal),
  resume: (id: string, input: ResumeInput, signal?: AbortSignal) =>
    streamEvents(`${base}/${id}/resume`, input, signal),
  retry: (id: string, signal?: AbortSignal) =>
    streamEvents(`${base}/${id}/retry`, {}, signal),
};
