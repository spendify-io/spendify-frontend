import { api } from "@/lib/api/client";
import type {
  CreateIngestionJobInput,
  CreateIngestionJobResult,
  IngestionJob,
  IngestionJobList,
} from "@/lib/contracts/ingestion";

const base = "/api/ingestion/jobs";

export const ingestionApi = {
  create: (input: CreateIngestionJobInput) =>
    api<CreateIngestionJobResult>(base, { method: "POST", json: input }),
  list: () => api<IngestionJobList>(`${base}?limit=50`),
  get: (id: string) => api<IngestionJob>(`${base}/${id}`),
  submit: (id: string) => api<IngestionJob>(`${base}/${id}/submit`, { method: "POST" }),
  retry: (id: string) => api<IngestionJob>(`${base}/${id}/retry`, { method: "POST" }),
  undo: (id: string) => api<IngestionJob>(`${base}/${id}/undo`, { method: "POST" }),
  /** Opens the file: the API redirects to a short-lived link. */
  fileUrl: (id: string) => `${base}/${id}/file`,
};
