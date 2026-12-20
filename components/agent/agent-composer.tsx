"use client";

import { ArrowUp, Square } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import type { AgentChat } from "@/hooks/use-agent-chat";
import { pendingApprovals } from "@/lib/agent/chat-state";
import { MAX_MESSAGE } from "@/lib/agent/page-context";

interface ComposerProps {
  chat: AgentChat;
  selectedCount: number;
  /** Sends the text; resolves false when the server didn't take it. */
  onSend: (text: string) => Promise<boolean>;
}

export function AgentComposer({ chat, selectedCount, onSend }: ComposerProps) {
  const [text, setText] = useState("");
  const streaming = chat.state.phase === "streaming";
  const waiting = pendingApprovals(chat.state).length > 0;
  const loading = chat.state.phase === "loading";
  const canSend = text.trim().length > 0 && !streaming && !waiting && !loading;

  const submit = async () => {
    const message = text.trim();
    if (!canSend) return;
    setText("");
    const accepted = await onSend(message);
    // Put the words back if they didn't go anywhere.
    if (!accepted) setText((current) => current || message);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <form onSubmit={onSubmit} className="border-t p-3">
      <InputGroup>
        {selectedCount > 0 && (
          <InputGroupAddon align="block-start">
            <InputGroupText className="text-xs">
              {selectedCount === 1
                ? "The selected transaction goes with your message"
                : `${selectedCount} selected transactions go with your message`}
            </InputGroupText>
          </InputGroupAddon>
        )}
        <InputGroupTextarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            waiting
              ? "Approve or reject the waiting action first"
              : "Record a purchase or ask about spending"
          }
          aria-label="Message the assistant"
          maxLength={MAX_MESSAGE}
          rows={2}
          className="max-h-40 min-h-14"
          autoFocus
        />
        <InputGroupAddon align="block-end" className="justify-end">
          {streaming ? (
            <InputGroupButton
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Stop"
              onClick={() => void chat.stop()}
            >
              <Square className="fill-current" />
            </InputGroupButton>
          ) : (
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              aria-label="Send"
              disabled={!canSend}
            >
              <ArrowUp />
            </InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
