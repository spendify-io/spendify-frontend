"use client";

import { FileText, MessagesSquare, RotateCcw } from "lucide-react";
import { useAgentChatContext, useAgentPanel } from "@/components/agent/agent-provider";
import { RISK_LABELS } from "@/components/agent/approval-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useApprovalInbox } from "@/hooks/use-agent-chat";
import type { Approval, ApprovalInbox } from "@/lib/contracts/agent";
import { formatAgo } from "@/lib/format";

type Entry = ApprovalInbox["items"][number];

function summaryOf(approval: Approval): string | null {
  return approval.preview.kind === "budget_change" ? null : approval.preview.summary;
}

function ChatCard({ entry, onOpen }: { entry: Entry; onOpen: () => void }) {
  const { thread, approvals } = entry;
  const review = thread.graph === "ingestion_review";
  const count = approvals.length;

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-2">
          {review ? (
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-label="Document review" />
          ) : (
            <MessagesSquare className="size-4 shrink-0 text-muted-foreground" aria-label="Chat" />
          )}
          <span className="truncate">{thread.title ?? "Untitled chat"}</span>
        </CardTitle>
        <CardDescription>
          {count === 1 ? "1 change waits" : `${count} changes wait`} for your decision. Asked{" "}
          {formatAgo(approvals[0]?.createdAt ?? thread.lastActivityAt)}.
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={onOpen}>
            Open the chat
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y rounded-lg border">
          {approvals.map((approval) => {
            const summary = summaryOf(approval);
            return (
              <li key={approval.id} className="flex items-start justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{approval.preview.title}</p>
                  {summary && <p className="text-sm text-muted-foreground">{summary}</p>}
                </div>
                <Badge variant={approval.risk === "DESTRUCTIVE" ? "destructive" : "secondary"}>
                  {RISK_LABELS[approval.risk]}
                </Badge>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

/**
 * Every change the assistant is waiting on you to approve, across your
 * chats and document reviews. Decisions are made in the chat, where the
 * full preview and edits are.
 */
export function InboxView() {
  const inbox = useApprovalInbox();
  const chat = useAgentChatContext();
  const panel = useAgentPanel();
  const items = inbox.data?.items ?? [];
  const more = (inbox.data?.total ?? 0) - items.reduce((sum, entry) => sum + entry.approvals.length, 0);

  const open = (threadId: string) => {
    void chat.openThread(threadId);
    panel.setOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">
          Changes the assistant proposed and is holding until you decide. Open the chat to see each
          one in full, edit it, or approve it.
        </p>
      </header>

      {inbox.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : inbox.isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Couldn&apos;t load your inbox</EmptyTitle>
            <EmptyDescription>Check your connection, then try again.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" size="sm" onClick={() => void inbox.refetch()}>
            <RotateCcw data-icon="inline-start" />
            Try again
          </Button>
        </Empty>
      ) : items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Nothing waits for you</EmptyTitle>
            <EmptyDescription>
              When the assistant wants to change your money, such as importing a statement or
              moving transactions, it asks here first.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((entry) => (
            <ChatCard key={entry.thread.id} entry={entry} onOpen={() => open(entry.thread.id)} />
          ))}
          {more > 0 && (
            <p className="text-sm text-muted-foreground">
              {more} more {more === 1 ? "change waits" : "changes wait"} in older chats.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
