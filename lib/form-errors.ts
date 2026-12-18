import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/lib/api/client";

/**
 * Puts API messages of the form "field: message" on matching form fields and
 * returns whatever is left for a toast.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError))
    return "Spendify couldn't be reached. Try again.";
  const leftover: string[] = [];
  for (const line of error.message.split("\n")) {
    const match = /^(\w+): (.+)$/.exec(line);
    const field = match?.[1] as Path<T> | undefined;
    if (match && field && fields.includes(field)) {
      setError(field, { type: "server", message: match[2] });
    } else {
      leftover.push(line);
    }
  }
  return leftover.length ? leftover.join("\n") : null;
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Spendify couldn't be reached. Try again.";
}
