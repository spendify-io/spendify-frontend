"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAgentChat, type AgentChat } from "@/hooks/use-agent-chat";
import { useIsMobile } from "@/hooks/use-mobile";
import { useStoredValue } from "@/lib/agent/stored-value";

const OPEN_KEY = "spendify.agent.open";

interface PanelControls {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

const PanelContext = createContext<PanelControls | null>(null);
const SelectionContext = createContext<string[]>([]);
const SetSelectionContext = createContext<(ids: string[]) => void>(() => {});
const ChatContext = createContext<AgentChat | null>(null);

/**
 * The assistant panel's state, kept above the pages so a chat (and a run in
 * progress) survives navigation and closing the panel.
 */
export function AgentProvider({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();
  const [stored, setStored] = useStoredValue(OPEN_KEY);
  // On phones the panel is a sheet, opened fresh each visit.
  const [sheetOpen, setSheetOpen] = useState(false);
  const open = isMobile ? sheetOpen : stored === "1";

  const setOpen = useCallback(
    (next: boolean) => {
      if (isMobile) setSheetOpen(next);
      else setStored(next ? "1" : null);
    },
    [isMobile, setStored],
  );
  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "j" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  const [selection, setSelection] = useState<string[]>([]);
  const chat = useAgentChat();
  const panel = useMemo(() => ({ open, setOpen, toggle }), [open, setOpen, toggle]);

  return (
    <PanelContext.Provider value={panel}>
      <SetSelectionContext.Provider value={setSelection}>
        <SelectionContext.Provider value={selection}>
          <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>
        </SelectionContext.Provider>
      </SetSelectionContext.Provider>
    </PanelContext.Provider>
  );
}

function required<T>(value: T | null, name: string): T {
  if (!value) throw new Error(`${name} must be used inside <AgentProvider>`);
  return value;
}

export function useAgentPanel(): PanelControls {
  return required(useContext(PanelContext), "useAgentPanel");
}

export function useAgentChatContext(): AgentChat {
  return required(useContext(ChatContext), "useAgentChatContext");
}

/** Ids the current page has selected, sent with each message. */
export function useAgentSelectionValue(): string[] {
  return useContext(SelectionContext);
}

/**
 * Tells the assistant which rows a page has selected, so "these" in a
 * message means them. Cleared when the page goes away.
 */
export function useAgentSelection(ids: readonly string[]) {
  const setSelection = useContext(SetSelectionContext);
  const key = ids.join(",");
  useEffect(() => {
    setSelection(key ? key.split(",") : []);
    return () => setSelection([]);
  }, [key, setSelection]);
}
