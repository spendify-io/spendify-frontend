"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { ingestionApi } from "@/lib/api/ingestion";
import {
  DuplicateFileError,
  type IngestionJob,
} from "@/lib/contracts/ingestion";
import { putFile, sha256Hex, uploadProblem, uploadType } from "@/lib/documents/upload";

export const documentKeys = {
  all: ["documents"] as const,
  one: (id: string) => ["documents", id] as const,
};

/** Reading is still going on: the list keeps polling. */
export function isReading(job: Pick<IngestionJob, "status">): boolean {
  return job.status === "QUEUED" || job.status === "PROCESSING";
}

export function useDocuments() {
  return useQuery({
    queryKey: documentKeys.all,
    queryFn: ingestionApi.list,
    refetchInterval: (query) =>
      query.state.data?.items.some(isReading) ? 1500 : false,
  });
}

export function useDocument(id: string | null) {
  return useQuery({
    queryKey: documentKeys.one(id ?? "none"),
    queryFn: () => ingestionApi.get(id!),
    enabled: id !== null,
  });
}

export function useRefreshDocuments() {
  const client = useQueryClient();
  return useCallback(
    () => client.invalidateQueries({ queryKey: documentKeys.all }),
    [client],
  );
}

const LOCALE = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/;

export interface Upload {
  /** Local id, for the list of uploads in progress. */
  key: string;
  fileName: string;
  phase: "checking" | "uploading" | "sending" | "failed";
  /** 0 to 1 while uploading. */
  progress: number;
  error: string | null;
  /** Set when this file was uploaded before: the earlier document. */
  duplicateOf: string | null;
}

/**
 * Uploads files the way the API expects: describe the file (with its
 * SHA-256), PUT it to storage, then submit it for reading. Resolves with
 * the submitted job, or null when the upload failed (the failure stays in
 * `uploads` until dismissed).
 */
export function useDocumentUpload() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const refresh = useRefreshDocuments();

  const patch = useCallback((key: string, change: Partial<Upload>) => {
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...change } : u)));
  }, []);

  const dismiss = useCallback((key: string) => {
    setUploads((list) => list.filter((u) => u.key !== key));
  }, []);

  const upload = useCallback(
    async (file: File): Promise<IngestionJob | null> => {
      const key = crypto.randomUUID();
      const fail = (error: string, duplicateOf: string | null = null) => {
        patch(key, { phase: "failed", error, duplicateOf });
        return null;
      };
      setUploads((list) => [
        ...list,
        { key, fileName: file.name, phase: "checking", progress: 0, error: null, duplicateOf: null },
      ]);
      const problem = uploadProblem(file);
      if (problem) return fail(problem);
      try {
        const sha256 = await sha256Hex(file);
        const { job, upload: ticket } = await ingestionApi.create({
          fileName: file.name,
          mimeType: uploadType(file)!,
          sizeBytes: file.size,
          sha256,
          ...(LOCALE.test(navigator.language) && { locale: navigator.language }),
        });
        patch(key, { phase: "uploading" });
        await putFile(ticket, file, (progress) => patch(key, { progress }));
        patch(key, { phase: "sending", progress: 1 });
        const submitted = await ingestionApi.submit(job.id);
        dismiss(key);
        void refresh();
        return submitted;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          const duplicate = DuplicateFileError.safeParse(error.body);
          if (duplicate.success) return fail(duplicate.data.message, duplicate.data.jobId);
        }
        void refresh();
        return fail(error instanceof Error ? error.message : "The upload failed. Try again.");
      }
    },
    [dismiss, patch, refresh],
  );

  return { uploads, upload, dismiss };
}
