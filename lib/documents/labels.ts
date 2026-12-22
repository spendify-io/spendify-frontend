import type { DocumentKind, IngestionJob, IngestionStage } from "@/lib/contracts/ingestion";

export const KIND_LABELS: Record<DocumentKind, string> = {
  BANK_STATEMENT: "Bank statement",
  RECEIPT: "Receipt",
  INVOICE: "Invoice",
  OTHER: "Document",
};

const STAGE_LABELS: Record<IngestionStage, string> = {
  fetch: "Fetching the file",
  ocr: "Reading the text",
  extract: "Finding the transactions",
  normalize: "Tidying the details",
  embed: "Indexing it for search",
};

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** Where reading has got to, for a job that is QUEUED or PROCESSING. */
export function readingLabel(job: Pick<IngestionJob, "status" | "stage">): string {
  if (job.status === "QUEUED" || !job.stage) return "Waiting for the reader";
  return STAGE_LABELS[job.stage];
}

/** What an import did, in a few words: "20 added · 8 already there", "Attached to 1 transaction". */
export function importLabel(job: Pick<IngestionJob, "summary">): string {
  const summary = job.summary;
  if (!summary) return "Reviewed";
  if (summary.undoneAt) return "Import undone";
  const parts = [
    summary.added > 0 ? `${summary.added} added` : null,
    summary.attached > 0 ? `attached to ${plural(summary.attached, "transaction")}` : null,
    summary.skipped > 0 ? `${summary.skipped} already there` : null,
  ].filter(Boolean);
  if (parts.length === 0) return "Nothing imported";
  const text = parts.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** What undoing an import will do, for the confirm dialog. */
export function undoDescription(job: Pick<IngestionJob, "summary">): string {
  const added = job.summary?.added ?? 0;
  const attached = job.summary?.attached ?? 0;
  const parts = [
    added > 0 ? `the ${plural(added, "transaction")} it added will be deleted` : null,
    attached > 0 ? `the file comes off the ${attached === 1 ? "transaction" : "transactions"} it was attached to` : null,
  ].filter(Boolean);
  const text = parts.join(", and ");
  const what = added + attached > 1 ? "any of them" : "that transaction";
  return `${text.charAt(0).toUpperCase() + text.slice(1)}. If ${what} changed since, nothing is undone.`;
}

/** The import added or attached something, and can still be undone. */
export function canUndo(job: Pick<IngestionJob, "status" | "summary">): boolean {
  const summary = job.summary;
  return (
    job.status === "COMPLETED" &&
    summary !== null &&
    summary.undoneAt === null &&
    summary.added + summary.attached > 0
  );
}
