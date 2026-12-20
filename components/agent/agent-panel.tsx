"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useStoredValue } from "@/lib/agent/stored-value";
import { AgentChat } from "./agent-chat";
import { useAgentPanel } from "./agent-provider";

const WIDTH_KEY = "spendify.agent.width";
const DEFAULT_WIDTH = 384;
const MIN_WIDTH = 320;
const MAX_WIDTH = 640;

const clamp = (width: number) => Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));

/** Drag or arrow keys on the panel's left edge change its width. */
function useResizableWidth() {
  const [stored, setStored] = useStoredValue(WIDTH_KEY);
  const [dragging, setDragging] = useState<number | null>(null);
  const start = useRef({ x: 0, width: 0 });
  const width = dragging ?? clamp(Number(stored) || DEFAULT_WIDTH);

  const handle = {
    role: "separator" as const,
    "aria-orientation": "vertical" as const,
    "aria-label": "Resize the assistant",
    "aria-valuemin": MIN_WIDTH,
    "aria-valuemax": MAX_WIDTH,
    "aria-valuenow": width,
    tabIndex: 0,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { x: event.clientX, width };
      setDragging(width);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (dragging === null) return;
      setDragging(clamp(start.current.width + start.current.x - event.clientX));
    },
    onPointerUp: () => {
      if (dragging !== null) setStored(String(dragging));
      setDragging(null);
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 64 : 16;
      if (event.key === "ArrowLeft") setStored(String(clamp(width + step)));
      else if (event.key === "ArrowRight") setStored(String(clamp(width - step)));
      else return;
      event.preventDefault();
    },
  };
  return { width, dragging: dragging !== null, handle };
}

function DesktopPanel() {
  const { width, dragging, handle } = useResizableWidth();
  // Toasts read this to stay clear of the panel (see globals.css).
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--agent-panel-width", `${width}px`);
    return () => {
      root.style.removeProperty("--agent-panel-width");
    };
  }, [width]);
  return (
    <aside
      aria-label="Assistant"
      style={{ width }}
      data-dragging={dragging || undefined}
      className="sticky top-14 flex h-[calc(100svh-3.5rem)] shrink-0 self-start border-l bg-background data-dragging:select-none"
    >
      <div
        {...handle}
        className="group absolute inset-y-0 -left-1.5 z-10 w-3 cursor-col-resize outline-none"
      >
        <span className="mx-auto block h-full w-px bg-transparent transition-colors group-hover:bg-ring group-focus-visible:bg-ring group-data-dragging:bg-ring" />
      </div>
      <AgentChat />
    </aside>
  );
}

/** The assistant beside the page on wide screens, in a sheet on phones. */
export function AgentPanel() {
  const isMobile = useIsMobile();
  const { open, setOpen } = useAgentPanel();

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={(next) => setOpen(next)}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        >
          <SheetTitle className="sr-only">Assistant</SheetTitle>
          <SheetDescription className="sr-only">
            Chat with the Spendify assistant about your transactions and budgets.
          </SheetDescription>
          <AgentChat />
        </SheetContent>
      </Sheet>
    );
  }
  return open ? <DesktopPanel /> : null;
}
