"use client";

import { Ban, Check, CircleAlert, CircleSlash, Hourglass } from "lucide-react";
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
import { toolLabel, type ToolLabel } from "@/lib/agent/tool-labels";
import type { TranscriptItem } from "@/lib/contracts/agent";

type ToolItem = Extract<TranscriptItem, { kind: "tool" }>;

const LINE_STATUS: Partial<Record<ToolLabel["status"], "running" | "error" | "pending">> = {
  running: "running",
  error: "error",
  pending: "pending",
};

function StatusIcon({ status }: { status: ToolLabel["status"] }) {
  switch (status) {
    case "running":
      return <Spinner />;
    case "pending":
      return <Hourglass />;
    case "ok":
      return <Check />;
    case "error":
      return <CircleAlert />;
    case "rejected":
      return <Ban />;
    case "cancelled":
      return <CircleSlash />;
  }
}

function formatArg(value: unknown): string {
  if (value === null) return "none";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

/** One tool call as a line in the chat, with what it was asked to do inside. */
export function ToolCall({ item, waiting }: { item: ToolItem; waiting: boolean }) {
  const label = toolLabel(item.name, item.outcome, waiting);
  const args =
    item.args && typeof item.args === "object" ? Object.entries(item.args) : [];

  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine status={LINE_STATUS[label.status]}>
            <TraceIcon>
              <StatusIcon status={label.status} />
            </TraceIcon>
            <TraceTitle>{label.title}</TraceTitle>
            {label.detail && (
              <TraceDescription className="min-w-0 shrink truncate">
                {label.detail}
              </TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          {args.length ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              {args.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-muted-foreground/80">{key}</dt>
                  <dd className="min-w-0 font-mono break-all text-foreground/80">
                    {formatArg(value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs">No inputs.</p>
          )}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
