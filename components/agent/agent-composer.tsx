"use client";

import { ArrowUp, CircleAlert, Paperclip, Square, X } from "lucide-react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import type { AgentChat } from "@/hooks/use-agent-chat";
import { useDocumentUpload } from "@/hooks/use-documents";
import { isReview, pendingApprovals } from "@/lib/agent/chat-state";
import { MAX_MESSAGE } from "@/lib/agent/page-context";
import { UPLOAD_ACCEPT } from "@/lib/documents/upload";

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
  const picker = useRef<HTMLInputElement>(null);
  const { uploads, upload, dismiss } = useDocumentUpload();
  const current = uploads.at(-1);

  // A document goes for reading and its review opens here.
  const attach = async (file: File | undefined) => {
    if (!file) return;
    const job = await upload(file);
    if (job?.threadId) await chat.openThread(job.threadId);
  };

  if (isReview(chat.state)) {
    return (
      <p className="border-t px-4 py-3 text-sm text-muted-foreground">
        This chat reviews {chat.state.document?.fileName ?? "a document"}. To ask the assistant
        something, start a new chat.
      </p>
    );
  }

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
        {current && (
          <InputGroupAddon align="block-start">
            <InputGroupText className="w-full text-xs" aria-live="polite">
              {current.phase === "failed" ? (
                <CircleAlert className="text-destructive" />
              ) : (
                <Spinner className="size-3" />
              )}
              <span className={current.phase === "failed" ? "min-w-0 flex-1 text-destructive" : "min-w-0 flex-1 truncate"}>
                {current.phase === "failed"
                  ? `${current.fileName}: ${current.error}`
                  : current.phase === "uploading"
                    ? `Uploading ${current.fileName} · ${Math.round(current.progress * 100)}%`
                    : current.phase === "sending"
                      ? `Sending ${current.fileName} for reading`
                      : `Checking ${current.fileName}`}
              </span>
              {current.phase === "failed" && (
                <InputGroupButton size="icon-xs" aria-label="Dismiss" onClick={() => dismiss(current.key)}>
                  <X />
                </InputGroupButton>
              )}
            </InputGroupText>
          </InputGroupAddon>
        )}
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
        <InputGroupAddon align="block-end" className="justify-between">
          <input
            ref={picker}
            type="file"
            accept={UPLOAD_ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              void attach(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <InputGroupButton
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Upload a statement, receipt or invoice"
            title="Upload a statement, receipt or invoice"
            disabled={streaming || loading || (current !== undefined && current.phase !== "failed")}
            onClick={() => picker.current?.click()}
          >
            <Paperclip />
          </InputGroupButton>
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
