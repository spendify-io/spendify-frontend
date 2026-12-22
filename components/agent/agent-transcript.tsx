"use client";

import { CircleAlert } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { springs } from "@/components/motion/springs";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Message, MessageContent } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import { Trace, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace";
import type { AgentChat } from "@/hooks/use-agent-chat";
import { isReview, pendingApprovals } from "@/lib/agent/chat-state";
import type { Approval, ApprovalDecision, TranscriptItem } from "@/lib/contracts/agent";
import { ApprovalCard } from "./approval-card";
import { DocumentStatus } from "./document-status";
import { ReasoningLine } from "./reasoning-line";
import { ToolCall } from "./tool-call";
import { UiBlockView } from "./ui-blocks";

const SUGGESTIONS = [
  "42 at Trader Joe's yesterday",
  "How is dining doing against its budget this month?",
  "Recategorize all Uber Eats as Dining",
];

function itemKey(item: TranscriptItem): string {
  return item.kind === "tool" ? `tool-${item.toolCallId}` : `${item.kind}-${item.id}`;
}

interface TranscriptProps {
  chat: AgentChat;
  onSuggest: (text: string) => void;
}

/** The conversation: messages, tool calls, approvals and rich results. */
export function AgentTranscript({ chat, onSuggest }: TranscriptProps) {
  const { state } = chat;
  const pending = pendingApprovals(state);
  const [choices, setChoices] = useState<Record<string, ApprovalDecision>>({});
  const streaming = state.phase === "streaming";
  const review = isReview(state);

  if (state.phase === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <Spinner />
        <span className="sr-only">Opening the chat</span>
      </div>
    );
  }

  if (!state.items.length && !streaming && !review) {
    return (
      <div className="flex flex-1 flex-col justify-center overflow-y-auto">
        <Empty className="border-none">
          <EmptyHeader>
            <EmptyTitle>Ask about your money</EmptyTitle>
            <EmptyDescription>
              Record spending in plain words, check a budget, or tidy up categories. Changes
              to many transactions wait for your approval.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="items-stretch">
            {SUGGESTIONS.map((text) => (
              <Button
                key={text}
                variant="outline"
                className="h-auto justify-start py-2 text-left whitespace-normal"
                onClick={() => onSuggest(text)}
              >
                {text}
              </Button>
            ))}
          </EmptyContent>
        </Empty>
        {state.error && <ErrorLine chat={chat} />}
      </div>
    );
  }

  const approvalFor = new Map<string, Approval>();
  for (const approval of state.approvals) {
    if (approval.toolCallId) approvalFor.set(approval.toolCallId, approval);
  }
  const toolIds = new Set(
    state.items.flatMap((item) => (item.kind === "tool" ? [item.toolCallId] : [])),
  );
  const loose = state.approvals.filter(
    (a) => a.status === "PENDING" && !(a.toolCallId && toolIds.has(a.toolCallId)),
  );
  const waitingCalls = new Set(pending.map((a) => a.toolCallId));
  const last = state.items.at(-1);
  // A streaming reasoning line already says "Thinking".
  const thinking = streaming && last?.kind === "reasoning";
  const busy =
    streaming &&
    !thinking &&
    !state.draftId &&
    !state.items.some(
      (item) => item.kind === "tool" && !item.outcome && !waitingCalls.has(item.toolCallId),
    );

  const choose = (approval: Approval, decision: ApprovalDecision | undefined) => {
    const next = { ...choices };
    if (decision) next[approval.id] = decision;
    else delete next[approval.id];
    if (decision && pending.every((a) => next[a.id])) {
      setChoices({});
      void chat.decide(pending.map((a) => ({ approvalId: a.id, decision: next[a.id] })));
    } else {
      setChoices(next);
    }
  };

  const card = (approval: Approval) => (
    <ApprovalCard
      key={approval.id}
      approval={approval}
      choice={approval.status === "PENDING" ? choices[approval.id] : undefined}
      waitingCount={pending.length}
      busy={streaming}
      onChoose={(decision) => choose(approval, decision)}
    />
  );

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <MessageScroller className="flex-1">
        <MessageScrollerViewport aria-label="Chat with the assistant">
          <MessageScrollerContent className="gap-4 px-4 py-4">
            {review && (
              <MessageScrollerItem>
                <DocumentStatus chat={chat} />
              </MessageScrollerItem>
            )}
            {/* Items already there when the chat opens stay still; new ones arrive. */}
            <AnimatePresence initial={false}>
              {state.items.map((item) => (
                <MessageScrollerItem
                  key={itemKey(item)}
                  messageId={itemKey(item)}
                  scrollAnchor={item.kind === "user"}
                >
                  <Arrive>
                    {item.kind === "user" && (
                      <Message align="end">
                        <MessageContent>
                          <Bubble variant="tinted" align="end">
                            <BubbleContent className="whitespace-pre-wrap">{item.text}</BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    )}
                    {item.kind === "assistant" && (
                      <Message>
                        <MessageContent>
                          <Bubble variant="ghost">
                            <BubbleContent className="whitespace-pre-wrap">{item.text}</BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    )}
                    {item.kind === "tool" && (
                      // p-px keeps the card outline inside the item, which clips its paint.
                      <div className="flex flex-col gap-2 p-px">
                        <ToolCall item={item} waiting={waitingCalls.has(item.toolCallId)} />
                        {approvalFor.has(item.toolCallId) && card(approvalFor.get(item.toolCallId)!)}
                      </div>
                    )}
                    {item.kind === "reasoning" && (
                      <ReasoningLine item={item} live={thinking && item === last} />
                    )}
                    {item.kind === "ui" && <UiBlockView block={item.block} />}
                  </Arrive>
                </MessageScrollerItem>
              ))}
            </AnimatePresence>
            {loose.map((approval) => (
              <MessageScrollerItem key={`approval-${approval.id}`}>{card(approval)}</MessageScrollerItem>
            ))}
            {busy && (
              <MessageScrollerItem>
                <Trace>
                  <TraceLine status="running">
                    <TraceIcon>
                      <Spinner />
                    </TraceIcon>
                    <TraceTitle>Thinking</TraceTitle>
                  </TraceLine>
                </Trace>
              </MessageScrollerItem>
            )}
            {state.error && (
              <MessageScrollerItem>
                <ErrorLine chat={chat} />
              </MessageScrollerItem>
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

/** Fades a new transcript item up into place. */
function Arrive({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <m.div
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.gentle}
    >
      {children}
    </m.div>
  );
}

function ErrorLine({ chat }: { chat: AgentChat }) {
  const { error, thread } = chat.state;
  if (!error) return null;
  const reload = (error.code === "network" || error.code === "cut_off") && thread;
  return (
    <div role="alert" className="flex items-start gap-2 px-4 text-sm">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p className="min-w-0 flex-1 text-destructive">{error.message}</p>
      {error.retryable && thread && (
        <Button variant="outline" size="xs" onClick={() => void chat.retry()}>
          Try again
        </Button>
      )}
      {reload && (
        <Button variant="outline" size="xs" onClick={() => void chat.openThread(thread.id)}>
          Reload chat
        </Button>
      )}
    </div>
  );
}
