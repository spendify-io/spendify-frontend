"use client";

import { Lightbulb } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import type { TranscriptItem } from "@/lib/contracts/agent";

type ReasoningItem = Extract<TranscriptItem, { kind: "reasoning" }>;

/** Summaries arrive as short markdown sections; the bold heading is decoration here. */
function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}

/** The newest line of the summary, so the collapsed line says what it is on now. */
function latestLine(text: string): string {
  const lines = plain(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.at(-1) ?? "";
}

/**
 * The model's reasoning, summarized by the API, as one line that opens to the
 * whole summary. "Thinking" while it streams; "Reasoning" once the answer
 * starts.
 */
export function ReasoningLine({ item, live }: { item: ReasoningItem; live: boolean }) {
  const latest = latestLine(item.text);
  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine status={live ? "running" : undefined}>
            <TraceIcon>{live ? <Spinner /> : <Lightbulb />}</TraceIcon>
            <TraceTitle className="shrink-0">{live ? "Thinking" : "Reasoning"}</TraceTitle>
            {latest && (
              <TraceDescription className="min-w-0 shrink truncate">{latest}</TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground/80">
            {plain(item.text).trim()}
          </p>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
