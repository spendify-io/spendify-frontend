"use client";

import { MessagesSquare } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAgentPanel } from "./agent-provider";

const noSubscribe = () => () => {};

/** ⌘J on Apple devices, Ctrl J elsewhere. */
function useShortcutLabel(): string {
  const mac = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => true,
  );
  return mac ? "⌘J" : "Ctrl J";
}

/** Opens and closes the assistant panel. ⌘J or Ctrl+J does the same. */
export function AgentToggle({ className }: { className?: string }) {
  const { open, toggle } = useAgentPanel();
  const shortcut = useShortcutLabel();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant={open ? "secondary" : "ghost"}
            size="sm"
            className={className}
            aria-pressed={open}
            aria-keyshortcuts="Meta+J Control+J"
            onClick={toggle}
          />
        }
      >
        <MessagesSquare />
        <span className="max-sm:sr-only">Assistant</span>
      </TooltipTrigger>
      <TooltipContent>
        {open ? "Close" : "Open"} the assistant <Kbd>{shortcut}</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}
