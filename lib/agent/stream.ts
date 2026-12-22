import { createParser } from "eventsource-parser";
import { ApiError, apiFetch, messageOf } from "@/lib/api/client";
import { SpendifyEvent } from "@/lib/contracts/agent";

/** An event from a thread's log, with its id: the cursor to resume after. */
export interface ThreadEvent {
  id: string;
  event: SpendifyEvent;
}

/** Waits `ms`, or less if `signal` aborts. */
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    function done() {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }
  });
}

/** Answers that won't change by asking again: the thread is gone or not ours. */
const FINAL = new Set([400, 403, 404]);

/**
 * Follows a thread's events from the one after `after` until `signal`
 * aborts, calling `onEvent` for each in order, validated against the shared
 * contract. Runs happen on the server, so a dropped connection loses
 * nothing: it reconnects (backing off up to 15 s) from the last id it saw.
 * Gives up only on an answer that won't change, which goes to `onGiveUp`.
 */
export async function followThread(
  threadId: string,
  after: string,
  onEvent: (event: ThreadEvent) => void,
  signal: AbortSignal,
  onGiveUp?: (error: ApiError) => void,
): Promise<void> {
  let cursor = after;
  let failures = 0;
  while (!signal.aborted) {
    try {
      const res = await apiFetch(
        `/api/agent/threads/${threadId}/events?after=${cursor}`,
        { signal, headers: { accept: "text/event-stream" } },
      );
      if (!res.ok || !res.body) throw new ApiError(res.status, await messageOf(res));
      failures = 0;
      const parser = createParser({
        onEvent: (message) => {
          let data: unknown;
          try {
            data = JSON.parse(message.data);
          } catch {
            data = undefined;
          }
          if (message.id) cursor = message.id;
          const parsed = SpendifyEvent.safeParse(data);
          if (parsed.success && message.id) onEvent({ id: message.id, event: parsed.data });
          else console.warn("Ignored an unknown agent event", message.data);
        },
      });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          parser.feed(value);
        }
      } finally {
        reader.releaseLock();
      }
      // The server closed the stream (a restart): pick it up again shortly.
      await pause(1000, signal);
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof ApiError && FINAL.has(error.status)) {
        onGiveUp?.(error);
        return;
      }
      failures++;
      await pause(Math.min(15_000, 1000 * 2 ** Math.min(failures - 1, 4)), signal);
    }
  }
}
