"use client";

import { CircleAlert, CircleCheck, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import type { AgentChat } from "@/hooks/use-agent-chat";
import { ingestionApi } from "@/lib/api/ingestion";
import { canUndo, importLabel, KIND_LABELS, readingLabel } from "@/lib/documents/labels";

/** The document a review chat is about, and how far it has got. */
export function DocumentStatus({ chat }: { chat: AgentChat }) {
  const doc = chat.state.document;
  if (!doc) return null;
  // Read, and the review is queued or running: the import isn't ready yet.
  const preparing =
    chat.state.phase === "streaming" || chat.state.thread?.status === "WAITING_INGESTION";
  const kind = doc.documentKind ?? doc.kindHint;

  return (
    <section aria-label="Document" className="flex flex-col gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm">
      <div className="flex items-center gap-2">
        <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate font-medium">{doc.fileName}</span>
        {kind && <Badge variant="secondary">{KIND_LABELS[kind]}</Badge>}
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Open ${doc.fileName}`}
          render={<a href={ingestionApi.fileUrl(doc.id)} target="_blank" rel="noreferrer" />}
          nativeButton={false}
        >
          <ExternalLink />
        </Button>
      </div>
      {(doc.status === "QUEUED" || doc.status === "PROCESSING") && (
        <div className="flex flex-col gap-1.5" aria-live="polite">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Spinner className="size-3.5" />
            {readingLabel(doc)}
          </p>
          <Progress value={doc.progressPct ?? 0} aria-label="Reading progress" />
        </div>
      )}
      {doc.status === "AWAITING_UPLOAD" && (
        <p className="text-muted-foreground">The upload didn&apos;t finish. Upload the file again from Documents.</p>
      )}
      {doc.status === "NEEDS_REVIEW" && (
        <p className="flex items-center gap-2 text-muted-foreground" aria-live="polite">
          {preparing ? <Spinner className="size-3.5" /> : <CircleCheck className="size-4 text-primary" />}
          {preparing ? "Read. Preparing the import" : "Read. Review the import below."}
        </p>
      )}
      {doc.status === "COMPLETED" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-muted-foreground">
            <CircleCheck className="size-4 text-primary" />
            {importLabel(doc)}
          </p>
          {canUndo(doc) && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              render={<Link href={`/dashboard/transactions?document=${doc.id}`} />}
              nativeButton={false}
            >
              View transactions
            </Button>
          )}
        </div>
      )}
      {doc.status === "FAILED" && (
        <div role="alert" className="flex items-start gap-2">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p className="min-w-0 flex-1 text-destructive">
            {doc.error?.message ?? "Spendify couldn't read this document."}
          </p>
          {doc.error?.retryable && (
            <Button variant="outline" size="xs" onClick={() => void chat.retryDocument()}>
              Try again
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
