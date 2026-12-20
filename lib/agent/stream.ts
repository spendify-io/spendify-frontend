import { createParser } from "eventsource-parser";
import { ApiError, apiFetch, messageOf } from "@/lib/api/client";
import { SpendifyEvent } from "@/lib/contracts/agent";

/**
 * POSTs to a run endpoint and yields its server-sent events, each validated
 * against the shared contract. Runs carry a body, so this reads the stream
 * with fetch rather than EventSource. Errors before the stream starts (404,
 * 409, validation) throw ApiError with the server's message.
 */
export async function* streamEvents(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): AsyncGenerator<SpendifyEvent> {
  const res = await apiFetch(path, {
    method: "POST",
    json: body,
    signal,
    headers: { accept: "text/event-stream" },
  });
  if (!res.ok || !res.body) throw new ApiError(res.status, await messageOf(res));

  const queue: SpendifyEvent[] = [];
  const parser = createParser({
    onEvent: (message) => {
      let data: unknown;
      try {
        data = JSON.parse(message.data);
      } catch {
        data = undefined;
      }
      const parsed = SpendifyEvent.safeParse(data);
      if (parsed.success) queue.push(parsed.data);
      else console.warn("Ignored an unknown agent event", message.data);
    },
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let finished = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        finished = true;
        break;
      }
      parser.feed(value);
      while (queue.length) yield queue.shift()!;
    }
  } finally {
    // A consumer that stops early closes the connection, which ends the run
    // on the server the same way leaving the page does.
    if (!finished) await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
