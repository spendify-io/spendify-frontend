"use client";

import {
  CircleAlert,
  EllipsisVertical,
  ExternalLink,
  FileText,
  FileUp,
  ListChecks,
  MessageSquareText,
  RotateCcw,
  Undo2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState, type DragEvent } from "react";
import { useAgentChatContext, useAgentPanel } from "@/components/agent/agent-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { isReading, useDocuments, useDocumentUpload, useRefreshDocuments, type Upload } from "@/hooks/use-documents";
import { useRefreshLedger } from "@/hooks/use-ledger";
import { ingestionApi } from "@/lib/api/ingestion";
import type { IngestionJob } from "@/lib/contracts/ingestion";
import { canUndo, importLabel, KIND_LABELS, readingLabel, undoDescription } from "@/lib/documents/labels";
import { UPLOAD_ACCEPT } from "@/lib/documents/upload";
import { errorMessage } from "@/lib/form-errors";

const when = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function StatusLine({ job }: { job: IngestionJob }) {
  switch (job.status) {
    case "AWAITING_UPLOAD":
      return <span className="text-muted-foreground">Upload didn&apos;t finish</span>;
    case "QUEUED":
    case "PROCESSING":
      return (
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Spinner className="size-3" />
          {readingLabel(job)}
        </span>
      );
    case "NEEDS_REVIEW":
      return <span className="font-medium text-attention">Ready to review</span>;
    case "COMPLETED":
      return <span className="text-muted-foreground">{importLabel(job)}</span>;
    case "FAILED":
      return (
        <span className="flex items-start gap-1.5 text-destructive">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
          <span>{job.error?.message ?? "Couldn't read this document"}</span>
        </span>
      );
  }
}

function UploadLine({ upload, onDismiss }: { upload: Upload; onDismiss: () => void }) {
  const failed = upload.phase === "failed";
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      {failed ? (
        <CircleAlert className="size-4 shrink-0 text-destructive" />
      ) : (
        <Spinner className="size-4 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="truncate font-medium">{upload.fileName}</p>
        {failed ? (
          <p className="text-sm text-destructive">{upload.error}</p>
        ) : (
          <Progress
            value={upload.phase === "uploading" ? Math.round(upload.progress * 100) : null}
            aria-label={`Uploading ${upload.fileName}`}
          />
        )}
      </div>
      {failed && (
        <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={onDismiss}>
          <X />
        </Button>
      )}
    </li>
  );
}

/** Uploads, reading progress and imports, newest first. */
export function DocumentsView() {
  const documents = useDocuments();
  const refresh = useRefreshDocuments();
  const refreshLedger = useRefreshLedger();
  const { uploads, upload, dismiss } = useDocumentUpload();
  const chat = useAgentChatContext();
  const { setOpen } = useAgentPanel();
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [undoing, setUndoing] = useState<IngestionJob | null>(null);

  const openReview = (job: IngestionJob) => {
    if (!job.threadId) return;
    setOpen(true);
    void chat.openThread(job.threadId);
  };

  const send = async (files: File[]) => {
    const jobs = await Promise.all(files.map((file) => upload(file)));
    const sent = jobs.filter((job): job is IngestionJob => job !== null);
    // One document: follow its review in the assistant.
    if (files.length === 1 && sent[0]) openReview(sent[0]);
    else if (sent.length > 1) {
      toast.add({
        type: "success",
        title: `Sent ${sent.length} documents for reading`,
        description: "Review each one here when it's read.",
      });
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void send([...event.dataTransfer.files]);
  };

  const retry = async (job: IngestionJob) => {
    try {
      await ingestionApi.retry(job.id);
      await refresh();
    } catch (error) {
      toast.add({ type: "error", title: "Couldn't send it again", description: errorMessage(error) });
    }
  };

  const undo = async (job: IngestionJob) => {
    try {
      await ingestionApi.undo(job.id);
      toast.add({ type: "success", title: `Undid the import of ${job.fileName}` });
      await Promise.all([refresh(), refreshLedger()]);
    } catch (error) {
      toast.add({ type: "error", title: "Couldn't undo the import", description: errorMessage(error) });
    }
  };

  const items = documents.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            Upload bank statements, receipts and invoices. Spendify reads them and proposes the
            transactions; nothing is added until you approve it.
          </p>
        </div>
        <Button onClick={() => picker.current?.click()}>
          <FileUp data-icon="inline-start" />
          Upload files
        </Button>
      </header>

      <input
        ref={picker}
        type="file"
        multiple
        accept={UPLOAD_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          void send([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-dragging={dragging || undefined}
        className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center transition-colors data-dragging:border-primary data-dragging:bg-primary/5"
      >
        <FileUp className="size-6 text-muted-foreground" aria-hidden />
        <p className="font-medium">
          <span className="pointer-coarse:hidden">Drop statements, receipts or invoices here</span>
          <span className="hidden pointer-coarse:inline">Add statements, receipts or invoices</span>
        </p>
        <p className="text-sm text-muted-foreground">PDF, photos (JPEG, PNG, WebP, HEIC) or CSV, up to 20 MB each</p>
        <Button variant="outline" size="sm" className="mt-1" onClick={() => picker.current?.click()}>
          Choose files
        </Button>
      </div>

      {uploads.length > 0 && (
        <ul aria-label="Uploads" className="flex flex-col divide-y rounded-xl border">
          {uploads.map((u) => (
            <UploadLine key={u.key} upload={u} onDismiss={() => dismiss(u.key)} />
          ))}
        </ul>
      )}

      {documents.isPending ? (
        <div className="flex flex-col gap-2" aria-busy>
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : documents.isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Documents didn&apos;t load</EmptyTitle>
            <EmptyDescription>{errorMessage(documents.error)}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No documents yet</EmptyTitle>
            <EmptyDescription>
              Upload a bank statement to import its transactions, or a receipt to attach it to the
              payment it records.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul aria-label="Documents" className="flex flex-col divide-y rounded-xl border">
          {items.map((job) => {
            const kind = job.documentKind ?? job.kindHint;
            const retryable = job.status === "FAILED" && job.error?.retryable;
            const linked = canUndo(job);
            return (
              <li key={job.id} className="flex items-center gap-3 px-4 py-3">
                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 truncate font-medium">{job.fileName}</span>
                    {kind && <Badge variant="secondary">{KIND_LABELS[kind]}</Badge>}
                  </div>
                  <div className="flex flex-col gap-0.5 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
                    <StatusLine job={job} />
                    <span className="hidden text-muted-foreground sm:inline" aria-hidden>
                      ·
                    </span>
                    <span className="text-muted-foreground">{when.format(new Date(job.createdAt))}</span>
                  </div>
                  {isReading(job) && job.status === "PROCESSING" && (
                    <Progress value={job.progressPct ?? 0} className="max-w-xs" aria-label={`Reading ${job.fileName}`} />
                  )}
                </div>
                {job.status === "NEEDS_REVIEW" && job.threadId && (
                  <Button size="sm" onClick={() => openReview(job)}>
                    Review
                  </Button>
                )}
                {retryable && (
                  <Button variant="outline" size="sm" onClick={() => void retry(job)}>
                    Try again
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${job.fileName}`} />}
                  >
                    <EllipsisVertical />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {job.threadId && (
                      <DropdownMenuItem onClick={() => openReview(job)}>
                        <MessageSquareText />
                        Open the review
                      </DropdownMenuItem>
                    )}
                    {linked && (
                      <DropdownMenuItem render={<Link href={`/dashboard/transactions?document=${job.id}`} />}>
                        <ListChecks />
                        View transactions
                      </DropdownMenuItem>
                    )}
                    {job.status !== "AWAITING_UPLOAD" && (
                      <DropdownMenuItem
                        render={<a href={ingestionApi.fileUrl(job.id)} target="_blank" rel="noreferrer" />}
                      >
                        <ExternalLink />
                        Open the file
                      </DropdownMenuItem>
                    )}
                    {retryable && (
                      <DropdownMenuItem onClick={() => void retry(job)}>
                        <RotateCcw />
                        Read it again
                      </DropdownMenuItem>
                    )}
                    {linked && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => setUndoing(job)}>
                          <Undo2 />
                          Undo import
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={undoing !== null} onOpenChange={(open) => !open && setUndoing(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Undo the import of {undoing?.fileName}?</AlertDialogTitle>
            <AlertDialogDescription>{undoing && undoDescription(undoing)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const job = undoing;
                setUndoing(null);
                if (job) void undo(job);
              }}
            >
              Undo import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
