"use client";

import { FileText, History, SquarePen, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useAgentThreads } from "@/hooks/use-agent-chat";
import { pageContext } from "@/lib/agent/page-context";
import { AgentComposer } from "./agent-composer";
import { useAgentChatContext, useAgentPanel, useAgentSelectionValue } from "./agent-provider";
import { AgentTranscript } from "./agent-transcript";

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function ago(iso: string): string {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  if (minutes > -60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
}

function HistoryMenu({ disabled }: { disabled: boolean }) {
  const chat = useAgentChatContext();
  const [open, setOpen] = useState(false);
  const threads = useAgentThreads(open);
  const current = chat.state.thread?.id;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Earlier chats" disabled={disabled} />}
      >
        <History />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Earlier chats</DropdownMenuLabel>
          {threads.isPending && (
            <div className="flex justify-center py-3 text-muted-foreground">
              <Spinner />
            </div>
          )}
          {threads.isError && (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">Couldn&apos;t load your chats.</p>
          )}
          {threads.data?.items.length === 0 && (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">No chats yet.</p>
          )}
          {threads.data?.items.map((thread) => (
            <DropdownMenuItem
              key={thread.id}
              onClick={() => void chat.openThread(thread.id)}
              className="flex items-baseline justify-between gap-3"
              data-current={thread.id === current || undefined}
            >
              <span className="flex min-w-0 items-center gap-1.5 data-current:font-medium">
                {thread.graph === "ingestion_review" && (
                  <FileText className="size-3.5 shrink-0 text-muted-foreground" aria-label="Document review" />
                )}
                <span className="truncate">{thread.title ?? "Untitled chat"}</span>
              </span>
              {/* Rendered only after the menu opens, so the clock is read on the client. */}
              <span className="shrink-0 text-xs text-muted-foreground">{ago(thread.lastActivityAt)}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The assistant: header, conversation and message box. */
export function AgentChat() {
  const chat = useAgentChatContext();
  const { setOpen } = useAgentPanel();
  const selection = useAgentSelectionValue();
  const pathname = usePathname();
  const streaming = chat.state.phase === "streaming";

  const send = useCallback(
    (text: string) => chat.send(text, pageContext(pathname, selection)),
    [chat, pathname, selection],
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b pr-2 pl-4">
        <h2 className="min-w-0 flex-1 truncate text-sm font-medium">
          {chat.state.thread?.title ?? "Assistant"}
        </h2>
        <HistoryMenu disabled={streaming} />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="New chat"
          onClick={chat.newChat}
          disabled={streaming || (!chat.state.thread && !chat.state.items.length)}
        >
          <SquarePen />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close assistant" onClick={() => setOpen(false)}>
          <X />
        </Button>
      </div>
      <AgentTranscript chat={chat} onSuggest={(text) => void send(text)} />
      <AgentComposer chat={chat} selectedCount={selection.length} onSend={send} />
    </div>
  );
}
