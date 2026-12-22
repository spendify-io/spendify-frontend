import {
  MAX_UPLOAD_BYTES,
  UPLOAD_FILE_TYPES,
  type UploadMimeType,
  type UploadTicket,
} from "@/lib/contracts/ingestion";

/** For <input accept>: the types, plus extensions browsers don't map. */
export const UPLOAD_ACCEPT = [...Object.keys(UPLOAD_FILE_TYPES), ".heic", ".heif", ".csv"].join(",");

const BY_EXTENSION: Record<string, UploadMimeType> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heic",
  csv: "text/csv",
};

/** The type to declare for a file; browsers report HEIC and CSV unevenly. */
export function uploadType(file: File): UploadMimeType | null {
  if (file.type in UPLOAD_FILE_TYPES) return file.type as UploadMimeType;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return BY_EXTENSION[extension] ?? null;
}

/** Why a file can't be uploaded, or null when it can. */
export function uploadProblem(file: File): string | null {
  if (!uploadType(file)) return "Upload a PDF, a photo (JPEG, PNG, WebP or HEIC) or a CSV file.";
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "Files can be up to 20 MB.";
  return null;
}

/** The file's SHA-256, as the upload ticket is signed for it. */
export async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * PUTs the file straight to storage with the ticket's signed headers,
 * reporting progress from 0 to 1. XHR, because fetch can't report upload
 * progress. The browser sets Content-Length itself.
 */
export function putFile(
  ticket: UploadTicket,
  file: Blob,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(ticket.method, ticket.url);
    for (const [name, value] of Object.entries(ticket.headers)) {
      if (name.toLowerCase() !== "content-length") xhr.setRequestHeader(name, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`The upload was refused (${xhr.status}). Try again.`));
    };
    xhr.onerror = () => reject(new Error("The upload didn't reach storage. Check your connection and try again."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}
